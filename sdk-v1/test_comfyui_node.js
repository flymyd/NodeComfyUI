import { ComfyUINode } from './ComfyUINode.js';

/**
 * ComfyUINode 基本功能测试
 */

// 配置测试参数
const COMFYUI_SERVER = 'localhost:8188'; // 请根据实际情况修改

async function testBasicFunctionality() {
  console.log('=== ComfyUINode 基本功能测试 ===\n');
  
  // 创建实例
  const comfyNode = new ComfyUINode(COMFYUI_SERVER);
  console.log('✓ ComfyUINode 实例创建成功');
  console.log(`  服务器地址: ${COMFYUI_SERVER}`);
  console.log(`  客户端ID: ${comfyNode.clientId}\n`);
  
  try {
    // 测试1: 获取队列状态
    console.log('测试1: 获取队列状态...');
    const queueStatus = await comfyNode.getQueueStatus();
    
    if (queueStatus.success) {
      console.log('✓ 队列状态获取成功');
      console.log(`  执行中任务: ${queueStatus.data.exec_info?.queue_remaining || 0}`);
      console.log(`  等待中任务: ${queueStatus.data.exec_info?.queue_remaining || 0}\n`);
    } else {
      console.log('✗ 队列状态获取失败:', queueStatus.error);
      console.log('  请确保 ComfyUI 服务器正在运行\n');
    }
    
    // 测试2: WebSocket 连接测试
    console.log('测试2: WebSocket 连接测试...');
    try {
      await comfyNode.connect();
      console.log('✓ WebSocket 连接成功');
      
      await comfyNode.disconnect();
      console.log('✓ WebSocket 断开成功\n');
    } catch (error) {
      console.log('✗ WebSocket 连接失败:', error.message);
      console.log('  请确保 ComfyUI 服务器支持 WebSocket 连接\n');
    }
    
    // 测试3: 简单的 prompt 提交测试（不执行）
    console.log('测试3: Prompt 提交测试...');
    const testPrompt = {
      "1": {
        "inputs": {
          "text": "test prompt"
        },
        "class_type": "TestNode"
      }
    };
    
    const promptResult = await comfyNode.queuePrompt(testPrompt);
    if (promptResult.success) {
      console.log('✓ Prompt 提交功能正常');
      console.log(`  返回的 Prompt ID: ${promptResult.prompt_id}\n`);
    } else {
      console.log('✗ Prompt 提交测试失败:', promptResult.error);
      console.log('  这可能是因为测试 prompt 格式不正确，这是正常的\n');
    }
    
  } catch (error) {
    console.error('测试过程中发生错误:', error);
  }
  
  console.log('=== 测试完成 ===');
  console.log('\n使用说明:');
  console.log('1. 确保 ComfyUI 服务器正在运行');
  console.log('2. 根据实际情况修改服务器地址');
  console.log('3. 查看 example_usage.js 获取详细使用示例');
  console.log('4. 查看 ComfyUINode_README.md 获取完整文档');
}

// 运行测试
testBasicFunctionality().catch(console.error);