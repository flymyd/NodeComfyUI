import { Client } from "@stable-canvas/comfyui-client";
import WebSocket from "ws";
import fetch from "node-fetch";
import { readFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runWorkflow() {
  try {
    const workflowPath = path.join(__dirname, "../api.json");
    const promptJson = JSON.parse(await readFile(workflowPath, "utf-8"));
    console.log("📄 工作流文件加载成功");
    // 2) 初始化 ComfyUI 客户端（仅使用 REST，不启用 WebSocket）
    const client = new Client({
      api_host: "192.168.192.26:8190",
      WebSocket,
      fetch,
    });

    console.log("🚀 开始以 REST 轮询方式执行工作流（不使用 WebSocket）...");

    // 3) 直接使用 fetch 提交任务（绕过客户端库的 JSON 解析问题）
     const client_id = uuidv4();
     console.log("正在提交任务到服务器...");
     
     const response = await fetch(`http://192.168.192.26:8190/prompt`, {
       method: "POST",
       headers: { "Content-Type": "application/json" },
       body: JSON.stringify({ prompt: promptJson, client_id }),
     });
     
     if (!response.ok) {
       const errorText = await response.text();
       throw new Error(`服务器返回错误 ${response.status}: ${errorText}`);
     }
     
     const queueResult = await response.json();
     const promptId = queueResult?.prompt_id;
     if (!promptId) {
       console.error("服务器响应:", queueResult);
       throw new Error("无法获取 prompt_id，提交任务失败");
     }

    console.log(`📋 任务已提交，ID: ${promptId}`);

    // 4) 轮询任务状态：使用直接 fetch 调用而不是客户端库方法
    let completed = false;
    let result = null;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    while (!completed) {
      await sleep(2000); // 间隔 2s 轮询
      try {
        // 优先按 promptId 查询历史
        const historyResponse = await fetch(`http://192.168.192.26:8190/history/${promptId}`);
        if (historyResponse.ok) {
          const historyById = await historyResponse.json();
          if (historyById && historyById[promptId]) {
            const item = historyById[promptId];
            if (item.status?.completed) {
              console.log("✨ 任务执行完成！");
              result = item;
              completed = true;
              break;
            } else {
              process.stdout.write("⏳ 执行中...\r");
              continue;
            }
          }
        }

        // 回退：获取队列，判断是否仍在运行/等待
        const queueResponse = await fetch(`http://192.168.192.26:8190/queue`);
        if (queueResponse.ok) {
          const queue = await queueResponse.json();
          const isRunning = Array.isArray(queue?.queue_running) && queue.queue_running.some((it) => it[1] === promptId);
          const isPending = Array.isArray(queue?.queue_pending) && queue.queue_pending.some((it) => it[1] === promptId);
          if (!isRunning && !isPending) {
            // 可能已完成，取全量 history 再确认
            const allHistoryResponse = await fetch(`http://192.168.192.26:8190/history`);
            if (allHistoryResponse.ok) {
              const allHistory = await allHistoryResponse.json();
              if (allHistory && allHistory[promptId]) {
                console.log("✨ 任务执行完成！");
                result = allHistory[promptId];
                completed = true;
                break;
              }
            }
          }
        }
      } catch (pollError) {
        console.error("轮询错误:", pollError?.message || pollError);
        await sleep(5000); // 出错时稍等更久
      }
    }

    process.stdout.write("\n");
    
    // 5) 处理输出结果
    const outputs = result.outputs || {};
    const imageResults = [];
    
    for (const [nodeId, nodeOutput] of Object.entries(outputs)) {
      if (nodeOutput.images && Array.isArray(nodeOutput.images)) {
        for (const img of nodeOutput.images) {
          imageResults.push({
            nodeId,
            filename: img.filename,
            subfolder: img.subfolder || '',
            type: img.type || 'output',
            url: `http://192.168.192.26:8190/view?filename=${encodeURIComponent(img.filename)}&subfolder=${encodeURIComponent(img.subfolder || '')}&type=${img.type || 'output'}`
          });
        }
      }
    }
    
    console.log(`🎨 生成了 ${imageResults.length} 张图像:`);
    imageResults.forEach((img, index) => {
      console.log(`  ${index + 1}. ${img.filename} (节点 ${img.nodeId})`);
      console.log(`     查看链接: ${img.url}`);
    });
    
    return {
      success: true,
      promptId,
      result,
      images: imageResults,
    };
  } catch (error) {
    console.error("❌ 执行失败:", error?.message || error);
    throw error;
  }
}

// 允许直接运行：node run_workflow.js
if (fileURLToPath(import.meta.url) === process.argv[1]) {
  runWorkflow()
    .then((res) => {
      // console.log("Workflow completed. Result:");
      console.dir(res, { depth: null });
      process.exit(0);
    })
    .catch((err) => {
      console.error("Workflow failed:", err);
      process.exit(1);
    });
}