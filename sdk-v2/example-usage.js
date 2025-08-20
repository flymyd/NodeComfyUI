import { ComfyUISDK } from './comfyui-sdk.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * ComfyUI SDK 使用示例
 * 演示如何使用SDK进行图片上传和工作流执行
 */

async function main() {
  // 1. 创建SDK实例
  const sdk = new ComfyUISDK({
    host: '192.168.192.26',  // 替换为你的ComfyUI服务器地址
    port: 8190,              // 替换为你的ComfyUI服务器端口
    protocol: 'http',
    pollInterval: 2000,      // 轮询间隔2秒
    maxPollAttempts: 300     // 最大轮询次数（10分钟）
  });

  try {
    console.log('🚀 ComfyUI SDK 使用示例开始...');
    
    // 2. 获取服务器信息
    console.log('\n📊 获取服务器信息...');
    const serverInfo = await sdk.getServerInfo();
    console.log('服务器信息:', {
      python_version: serverInfo.python_version,
      pytorch_version: serverInfo.pytorch_version,
      devices: serverInfo.devices
    });

    // 3. 图片上传示例
    // console.log('\n📤 图片上传示例...');
    // await demonstrateImageUpload(sdk);

    // 4. 工作流执行示例
    console.log('\n⚙️ 工作流执行示例...');
    await demonstrateWorkflowExecution(sdk);

    // 5. WebSocket连接示例（可选）
    console.log('\n🔗 WebSocket连接示例...');
    await demonstrateWebSocketConnection(sdk);

  } catch (error) {
    console.error('❌ 示例执行失败:', error.message);
  } finally {
    // 清理资源
    await sdk.cleanup();
    console.log('\n✅ 示例执行完成');
  }
}

/**
 * 演示图片上传功能
 */
async function demonstrateImageUpload(sdk) {
  try {
    // 创建一个示例图片（实际使用时替换为真实图片路径）
    const imagePath = path.join(__dirname, 'test-image.png');
    
    // 检查图片是否存在
    if (!fs.existsSync(imagePath)) {
      console.log('⚠️ 测试图片不存在，跳过图片上传示例');
      console.log('💡 提示: 请将测试图片放在项目根目录下，命名为 test-image.png');
      return;
    }

    // 读取图片文件
    const imageBuffer = fs.readFileSync(imagePath);
    const filename = 'uploaded-test-image.png';

    // 上传图片
    const uploadResult = await sdk.uploadImage(imageBuffer, filename, true);
    
    if (uploadResult.success) {
      console.log('✅ 图片上传成功:', uploadResult.message);
      console.log('📁 上传信息:', uploadResult.data);
    } else {
      console.error('❌ 图片上传失败:', uploadResult.error);
    }

  } catch (error) {
    console.error('❌ 图片上传示例失败:', error.message);
  }
}

/**
 * 演示工作流执行功能
 */
async function demonstrateWorkflowExecution(sdk) {
  try {
    // 加载工作流JSON文件
    const workflowPath = path.join(__dirname, 'api.json');
    
    if (!fs.existsSync(workflowPath)) {
      console.log('⚠️ 工作流文件 api.json 不存在，跳过工作流执行示例');
      console.log('💡 提示: 请确保项目根目录下有 api.json 工作流文件');
      return;
    }

    const workflowJson = JSON.parse(fs.readFileSync(workflowPath, 'utf-8'));
    console.log('📄 工作流文件加载成功');

    // 执行工作流
    console.log('🚀 开始执行工作流...');
    const result = await sdk.executeWorkflow(workflowJson);

    if (result.success) {
      console.log('\n✅ 工作流执行成功!');
      console.log(`📋 Prompt ID: ${result.promptId}`);
      console.log(`🖼️ 生成图片数量: ${result.images.length}`);
      
      // 保存生成的图片
      for (let i = 0; i < result.images.length; i++) {
        const image = result.images[i];
        const outputPath = path.join(__dirname, `output-${i + 1}-${image.filename}`);
        fs.writeFileSync(outputPath, Buffer.from(image.buffer));
        console.log(`💾 图片已保存: ${outputPath}`);
      }
    } else {
      console.error('❌ 工作流执行失败:', result.error);
    }

  } catch (error) {
    console.error('❌ 工作流执行示例失败:', error.message);
  }
}

/**
 * 演示WebSocket连接功能
 */
async function demonstrateWebSocketConnection(sdk) {
  try {
    console.log('🔗 尝试建立WebSocket连接...');
    
    // 连接WebSocket
    await sdk.connectWebSocket();
    
    // 保持连接一段时间以接收消息
    console.log('⏱️ 保持WebSocket连接5秒钟...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // 断开连接
    await sdk.disconnectWebSocket();
    
  } catch (error) {
    console.error('❌ WebSocket连接示例失败:', error.message);
  }
}

/**
 * 简单的工作流执行示例（仅提交和轮询）
 */
export async function simpleWorkflowExample() {
  const sdk = new ComfyUISDK({
    host: 'localhost',
    port: 8188
  });

  try {
    // 示例工作流（简单的文本到图片）
    const simpleWorkflow = {
      "3": {
        "inputs": {
          "seed": 42,
          "steps": 20,
          "cfg": 8,
          "sampler_name": "euler",
          "scheduler": "normal",
          "denoise": 1,
          "model": ["4", 0],
          "positive": ["6", 0],
          "negative": ["7", 0],
          "latent_image": ["5", 0]
        },
        "class_type": "KSampler"
      },
      "4": {
        "inputs": {
          "ckpt_name": "v1-5-pruned-emaonly.ckpt"
        },
        "class_type": "CheckpointLoaderSimple"
      },
      "5": {
        "inputs": {
          "width": 512,
          "height": 512,
          "batch_size": 1
        },
        "class_type": "EmptyLatentImage"
      },
      "6": {
        "inputs": {
          "text": "beautiful landscape, mountains, sunset",
          "clip": ["4", 1]
        },
        "class_type": "CLIPTextEncode"
      },
      "7": {
        "inputs": {
          "text": "text, watermark",
          "clip": ["4", 1]
        },
        "class_type": "CLIPTextEncode"
      },
      "8": {
        "inputs": {
          "samples": ["3", 0],
          "vae": ["4", 2]
        },
        "class_type": "VAEDecode"
      },
      "9": {
        "inputs": {
          "filename_prefix": "ComfyUI",
          "images": ["8", 0]
        },
        "class_type": "SaveImage"
      }
    };

    const result = await sdk.executeWorkflow(simpleWorkflow);
    
    if (result.success) {
      console.log('🎉 简单工作流执行成功!');
      return result;
    } else {
      console.error('❌ 简单工作流执行失败:', result.error);
      return result;
    }
    
  } catch (error) {
    console.error('❌ 简单工作流示例失败:', error.message);
    return { success: false, error: error.message };
  } finally {
    await sdk.cleanup();
  }
}

/**
 * 图片上传专用示例
 */
export async function imageUploadExample(imagePath, filename) {
  const sdk = new ComfyUISDK({
    host: 'localhost',
    port: 8188
  });

  try {
    const imageBuffer = fs.readFileSync(imagePath);
    const result = await sdk.uploadImage(imageBuffer, filename);
    
    if (result.success) {
      console.log('✅ 图片上传成功:', result.message);
      return result;
    } else {
      console.error('❌ 图片上传失败:', result.error);
      return result;
    }
    
  } catch (error) {
    console.error('❌ 图片上传示例失败:', error.message);
    return { success: false, error: error.message };
  }
}

// 如果直接运行此文件，执行主示例
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

// 导出示例函数
export { main as runAllExamples };