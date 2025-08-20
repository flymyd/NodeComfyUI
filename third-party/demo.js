const { Client } = require("@stable-canvas/comfyui-client");
const WebSocket = require("ws");
const fetch = require("node-fetch");
const fs = require("fs").promises;
const path = require("path");

/**
 * 异步函数：运行 ComfyUI 工作流
 * 直到远端成功返回最终任务执行结果
 */
async function runComfyUIWorkflow() {
  try {
    // 1. 读取本地工作流文件
    const workflowPath = path.join(__dirname, "../api.json");
    const workflowContent = await fs.readFile(workflowPath, "utf-8");
    const promptJson = JSON.parse(workflowContent);

    console.log("工作流文件加载成功");

    // 2. 创建 ComfyUI 客户端实例
    const client = new Client({
      api_host: "192.168.192.26:8188",
      WebSocket,
      fetch,
    });

    console.log("正在连接到 ComfyUI 服务器...");

    // 3. 连接 WebSocket
    client.connect();

    console.log("WebSocket 连接成功，开始执行工作流...");

    // 4. 入队工作流并等待执行完成
    const result = await client.enqueue(promptJson, {
      progress: ({ max, value }) => {
        if (typeof max === "number" && typeof value === "number") {
          const percent = Math.round((value / max) * 100);
          process.stdout.write(`\r执行进度: ${value}/${max} (${percent}%)`);
        } else {
          process.stdout.write(`\r执行中: ${value}`);
        }
      },
    });

    console.log("\n\n✅ 工作流执行完成！");
    
    // 5. 返回结果
    return result;
  } catch (error) {
    console.error("❌ 执行失败:", error.message);
    throw error;
  }
}

// 如果直接运行此文件
if (require.main === module) {
  runComfyUIWorkflow()
    .then((result) => {
      console.log("📄 执行结果:");
      console.log(JSON.stringify(result, null, 2));
    })
    .catch((error) => {
      console.error("程序执行失败:", error);
      process.exit(1);
    });
}

module.exports = { runComfyUIWorkflow };