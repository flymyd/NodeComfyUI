import fs from 'fs';
import path from 'path';
import { ComfyUINode } from './ComfyUINode.js';

/**
 * ComfyUINode 使用示例
 */

// 配置ComfyUI服务器地址
const COMFYUI_SERVER = '192.168.192.26:8190'; // 根据实际情况修改

// 创建ComfyUINode实例
const comfyNode = new ComfyUINode(COMFYUI_SERVER);

/**
 * 示例1: 上传图片
 */
async function uploadImageExample() {
  console.log('=== 图片上传示例 ===');
  
  try {
    // 读取本地图片文件
    const imagePath = './test_image.png'; // 替换为实际图片路径
    
    if (!fs.existsSync(imagePath)) {
      console.log('测试图片不存在，跳过上传示例');
      return;
    }
    
    const imageBuffer = fs.readFileSync(imagePath);
    const filename = path.basename(imagePath);
    
    // 上传图片
    const result = await comfyNode.uploadImage(imageBuffer, filename);
    
    if (result.success) {
      console.log('图片上传成功:', result.data);
    } else {
      console.error('图片上传失败:', result.error);
    }
  } catch (error) {
    console.error('上传图片时发生错误:', error);
  }
}

/**
 * 示例2: 执行prompt工作流
 */
async function executeWorkflowExample() {
  console.log('\n=== Prompt工作流执行示例 ===');
  
  try {
    // 示例prompt JSON（这是一个简单的文本生成示例）
    // 实际使用时需要根据你的ComfyUI工作流来构建prompt
    const promptJson = {
      "3": {
        "inputs": {
          "seed": 156680208700286,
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
        "class_type": "KSampler",
        "_meta": {
          "title": "KSampler"
        }
      },
      "4": {
        "inputs": {
          "ckpt_name": "v1-5-pruned-emaonly.ckpt"
        },
        "class_type": "CheckpointLoaderSimple",
        "_meta": {
          "title": "Load Checkpoint"
        }
      },
      "5": {
        "inputs": {
          "width": 512,
          "height": 512,
          "batch_size": 1
        },
        "class_type": "EmptyLatentImage",
        "_meta": {
          "title": "Empty Latent Image"
        }
      },
      "6": {
        "inputs": {
          "text": "beautiful scenery nature glass bottle landscape, purple galaxy bottle,",
          "clip": ["4", 1]
        },
        "class_type": "CLIPTextEncode",
        "_meta": {
          "title": "CLIP Text Encode (Prompt)"
        }
      },
      "7": {
        "inputs": {
          "text": "text, watermark",
          "clip": ["4", 1]
        },
        "class_type": "CLIPTextEncode",
        "_meta": {
          "title": "CLIP Text Encode (Prompt)"
        }
      },
      "8": {
        "inputs": {
          "samples": ["3", 0],
          "vae": ["4", 2]
        },
        "class_type": "VAEDecode",
        "_meta": {
          "title": "VAE Decode"
        }
      },
      "9": {
        "inputs": {
          "filename_prefix": "ComfyUI",
          "images": ["8", 0]
        },
        "class_type": "SaveImage",
        "_meta": {
          "title": "Save Image"
        }
      }
    };
    
    // 执行工作流（默认会避免缓存）
    console.log('开始执行工作流...');
    const result = await comfyNode.executePromptWorkflow(promptJson);
    
    // 如果你想使用缓存（不推荐，除非确实需要），可以这样调用：
    // const result = await comfyNode.executePromptWorkflow(promptJson, { avoidCache: false });
    
    if (result.success) {
      console.log('\n工作流执行成功!');
      console.log('Prompt ID:', result.prompt_id);
      
      // 处理输出图片
      if (result.outputs) {
        for (const [nodeId, nodeOutput] of Object.entries(result.outputs)) {
          if (nodeOutput.images && nodeOutput.images.length > 0) {
            console.log(`\n节点 ${nodeId} 生成了 ${nodeOutput.images.length} 张图片:`);
            
            nodeOutput.images.forEach((image, index) => {
              console.log(`  图片 ${index + 1}: ${image.filename}`);
              
              // 可选：保存图片到本地
              const outputPath = `./output_${nodeId}_${index}_${image.filename}`;
              fs.writeFileSync(outputPath, image.buffer);
              console.log(`    已保存到: ${outputPath}`);
            });
          }
        }
      }
    } else {
      console.error('工作流执行失败:', result.error);
    }
  } catch (error) {
    console.error('执行工作流时发生错误:', error);
  }
}

/**
 * 示例3: 获取队列状态
 */
async function getQueueStatusExample() {
  console.log('\n=== 队列状态查询示例 ===');
  
  try {
    const result = await comfyNode.getQueueStatus();
    
    if (result.success) {
      console.log('队列状态:', JSON.stringify(result.data, null, 2));
    } else {
      console.error('获取队列状态失败:', result.error);
    }
  } catch (error) {
    console.error('查询队列状态时发生错误:', error);
  }
}

/**
 * 示例4: 从JSON文件加载prompt并执行
 */
async function executeFromJsonFile() {
  console.log('\n=== 从JSON文件执行工作流示例 ===');
  
  try {
    const jsonFilePath = './api.json'; // 替换为实际的workflow JSON文件路径
    
    if (!fs.existsSync(jsonFilePath)) {
      console.log('工作流JSON文件不存在，跳过此示例');
      return;
    }
    
    // 读取JSON文件
    const jsonContent = fs.readFileSync(jsonFilePath, 'utf8');
    const promptJson = JSON.parse(jsonContent);
    
    console.log('从文件加载的工作流:', jsonFilePath);
    
    // 执行工作流
    const result = await comfyNode.executePromptWorkflow(promptJson);
    
    if (result.success) {
      console.log('工作流执行成功!');
      // 处理结果...
    } else {
      console.error('工作流执行失败:', result.error);
    }
  } catch (error) {
    console.error('从JSON文件执行工作流时发生错误:', error);
  }
}

/**
 * 主函数 - 运行所有示例
 */
async function main() {
  console.log('ComfyUINode 使用示例');
  console.log('服务器地址:', COMFYUI_SERVER);
  console.log('客户端ID:', comfyNode.clientId);
  
  // 运行示例
  // await uploadImageExample();
  // await executeWorkflowExample();
  await getQueueStatusExample();
  await executeFromJsonFile();
  
  console.log('\n所有示例执行完成!');
}

// 如果直接运行此文件，则执行主函数
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export {
  uploadImageExample,
  executeWorkflowExample,
  getQueueStatusExample,
  executeFromJsonFile
};