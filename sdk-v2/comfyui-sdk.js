import fetch from 'node-fetch';
import FormData from 'form-data';
import WebSocket from 'ws';
import { v4 as uuidv4 } from 'uuid';

/**
 * ComfyUI Node.js SDK
 * 基于ComfyUI API文档实现的完整SDK，支持图片上传和工作流执行
 */
export class ComfyUISDK {
  constructor(options = {}) {
    this.host = options.host || 'localhost';
    this.port = options.port || 8188;
    this.protocol = options.protocol || 'http';
    this.wsProtocol = options.wsProtocol || 'ws';
    this.clientId = options.clientId || uuidv4();
    this.baseUrl = `${this.protocol}://${this.host}:${this.port}`;
    this.wsUrl = `${this.wsProtocol}://${this.host}:${this.port}/ws?clientId=${this.clientId}`;
    this.ws = null;
    this.pollInterval = options.pollInterval || 2000; // 轮询间隔，默认2秒
    this.maxPollAttempts = options.maxPollAttempts || 300; // 最大轮询次数，默认10分钟
  }

  /**
   * 获取服务器信息
   */
  async getServerInfo() {
    try {
      const response = await fetch(`${this.baseUrl}/system_stats`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      throw new Error(`获取服务器信息失败: ${error.message}`);
    }
  }

  /**
   * 获取可用模型列表
   */
  async getModels() {
    try {
      const response = await fetch(`${this.baseUrl}/models`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      throw new Error(`获取模型列表失败: ${error.message}`);
    }
  }

  /**
   * 获取节点信息
   */
  async getObjectInfo(nodeClass = null) {
    try {
      const url = nodeClass 
        ? `${this.baseUrl}/object_info/${nodeClass}`
        : `${this.baseUrl}/object_info`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      throw new Error(`获取节点信息失败: ${error.message}`);
    }
  }

  /**
   * 上传图片到ComfyUI服务器
   * @param {Buffer|Uint8Array} imageBuffer - 图片数据
   * @param {string} filename - 文件名
   * @param {boolean} overwrite - 是否覆盖同名文件
   * @returns {Promise<Object>} 服务器响应
   */
  async uploadImage(imageBuffer, filename, overwrite = true) {
    try {
      const formData = new FormData();
      formData.append('image', imageBuffer, filename);
      formData.append('overwrite', overwrite.toString());

      const response = await fetch(`${this.baseUrl}/upload/image`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log(`✅ 图片上传成功: ${filename}`);
      return {
        success: true,
        data: result,
        message: `图片 ${filename} 上传成功`
      };
    } catch (error) {
      console.error(`❌ 图片上传失败: ${error.message}`);
      return {
        success: false,
        error: error.message,
        message: `图片 ${filename} 上传失败`
      };
    }
  }

  /**
   * 上传遮罩图片
   * @param {Buffer|Uint8Array} imageBuffer - 图片数据
   * @param {string} filename - 文件名
   * @param {Object} originalRef - 原始图片引用
   * @param {boolean} overwrite - 是否覆盖同名文件
   * @returns {Promise<Object>} 服务器响应
   */
  async uploadMask(imageBuffer, filename, originalRef, overwrite = true) {
    try {
      const formData = new FormData();
      formData.append('image', imageBuffer, filename);
      formData.append('originalRef', JSON.stringify(originalRef));
      formData.append('overwrite', overwrite.toString());

      const response = await fetch(`${this.baseUrl}/upload/mask`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log(`✅ 遮罩图片上传成功: ${filename}`);
      return {
        success: true,
        data: result,
        message: `遮罩图片 ${filename} 上传成功`
      };
    } catch (error) {
      console.error(`❌ 遮罩图片上传失败: ${error.message}`);
      return {
        success: false,
        error: error.message,
        message: `遮罩图片 ${filename} 上传失败`
      };
    }
  }

  /**
   * 提交prompt到执行队列
   * @param {Object} prompt - JSON格式的prompt工作流
   * @returns {Promise<Object>} 包含prompt_id的响应
   */
  async queuePrompt(prompt) {
    try {
      const response = await fetch(`${this.baseUrl}/prompt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: prompt,
          client_id: this.clientId
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      
      if (result.error) {
        throw new Error(`Prompt验证失败: ${JSON.stringify(result.node_errors)}`);
      }

      console.log(`📋 Prompt已提交到队列，ID: ${result.prompt_id}`);
      return {
        success: true,
        prompt_id: result.prompt_id,
        number: result.number,
        data: result
      };
    } catch (error) {
      console.error(`❌ 提交prompt失败: ${error.message}`);
      return {
        success: false,
        error: error.message,
        message: 'Prompt提交失败'
      };
    }
  }

  /**
   * 获取队列状态
   */
  async getQueue() {
    try {
      const response = await fetch(`${this.baseUrl}/queue`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      throw new Error(`获取队列状态失败: ${error.message}`);
    }
  }

  /**
   * 获取执行历史
   * @param {string} promptId - 可选的prompt ID
   */
  async getHistory(promptId = null) {
    try {
      const url = promptId 
        ? `${this.baseUrl}/history/${promptId}`
        : `${this.baseUrl}/history`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      throw new Error(`获取执行历史失败: ${error.message}`);
    }
  }

  /**
   * 中断当前执行
   */
  async interrupt() {
    try {
      const response = await fetch(`${this.baseUrl}/interrupt`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      console.log('⏹️ 执行已中断');
      return { success: true, message: '执行已中断' };
    } catch (error) {
      console.error(`❌ 中断执行失败: ${error.message}`);
      return {
        success: false,
        error: error.message,
        message: '中断执行失败'
      };
    }
  }

  /**
   * 获取生成的图片
   * @param {string} filename - 文件名
   * @param {string} subfolder - 子文件夹
   * @param {string} type - 文件类型
   */
  async getImage(filename, subfolder = '', type = 'output') {
    try {
      const params = new URLSearchParams({
        filename,
        subfolder,
        type
      });
      const response = await fetch(`${this.baseUrl}/view?${params}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      return await response.arrayBuffer();
    } catch (error) {
      throw new Error(`获取图片失败: ${error.message}`);
    }
  }

  /**
   * 轮询等待prompt执行完成
   * @param {string} promptId - prompt ID
   * @returns {Promise<Object>} 执行结果
   */
  async waitForCompletion(promptId) {
    let attempts = 0;
    
    while (attempts < this.maxPollAttempts) {
      try {
        // 首先检查特定prompt的历史
        const historyResponse = await this.getHistory(promptId);
        
        if (historyResponse && historyResponse[promptId]) {
          const execution = historyResponse[promptId];
          if (execution.status && execution.status.completed) {
            console.log('✨ 工作流执行完成！');
            return {
              success: true,
              data: execution,
              message: '工作流执行完成'
            };
          }
        }

        // 检查队列状态
        const queue = await this.getQueue();
        const isRunning = queue.queue_running && 
          queue.queue_running.some(item => item[1] === promptId);
        const isPending = queue.queue_pending && 
          queue.queue_pending.some(item => item[1] === promptId);

        if (!isRunning && !isPending) {
          // 可能已完成，再次检查历史
          const allHistory = await this.getHistory();
          if (allHistory && allHistory[promptId]) {
            console.log('✨ 工作流执行完成！');
            return {
              success: true,
              data: allHistory[promptId],
              message: '工作流执行完成'
            };
          }
        }

        // 显示进度
        process.stdout.write(`⏳ 执行中... (${attempts + 1}/${this.maxPollAttempts})\r`);
        
        await new Promise(resolve => setTimeout(resolve, this.pollInterval));
        attempts++;
      } catch (error) {
        console.error(`轮询错误: ${error.message}`);
        await new Promise(resolve => setTimeout(resolve, this.pollInterval * 2));
        attempts++;
      }
    }

    return {
      success: false,
      error: '执行超时',
      message: `工作流执行超时，已轮询 ${attempts} 次`
    };
  }

  /**
   * 执行完整的工作流程：提交prompt并等待完成
   * @param {Object} prompt - JSON格式的prompt工作流
   * @returns {Promise<Object>} 完整的执行结果
   */
  async executeWorkflow(prompt) {
    console.log('🚀 开始执行工作流...');
    
    // 1. 提交prompt到队列
    const queueResult = await this.queuePrompt(prompt);
    if (!queueResult.success) {
      return queueResult;
    }

    const promptId = queueResult.prompt_id;
    
    // 2. 等待执行完成
    const completionResult = await this.waitForCompletion(promptId);
    if (!completionResult.success) {
      return completionResult;
    }

    // 3. 解析输出图片
    const execution = completionResult.data;
    const images = [];
    
    if (execution.outputs) {
      for (const [nodeId, nodeOutput] of Object.entries(execution.outputs)) {
        if (nodeOutput.images) {
          for (const imageInfo of nodeOutput.images) {
            try {
              const imageBuffer = await this.getImage(
                imageInfo.filename,
                imageInfo.subfolder,
                imageInfo.type
              );
              images.push({
                nodeId,
                filename: imageInfo.filename,
                subfolder: imageInfo.subfolder,
                type: imageInfo.type,
                buffer: imageBuffer,
                info: imageInfo
              });
              console.log(`📸 获取图片: ${imageInfo.filename}`);
            } catch (error) {
              console.error(`获取图片失败: ${error.message}`);
            }
          }
        }
      }
    }

    return {
      success: true,
      promptId,
      execution,
      images,
      message: `工作流执行完成，生成了 ${images.length} 张图片`
    };
  }

  /**
   * 连接WebSocket（可选功能，用于实时监听）
   */
  async connectWebSocket() {
    return new Promise((resolve, reject) => {
      try {
        this.ws = new WebSocket(this.wsUrl);
        
        this.ws.on('open', () => {
          console.log('🔗 WebSocket连接已建立');
          resolve();
        });
        
        this.ws.on('message', (data, isBinary) => {
          if (!isBinary) {
            try {
              const message = JSON.parse(data.toString());
              this.handleWebSocketMessage(message);
            } catch (error) {
              console.error('解析WebSocket消息失败:', error);
            }
          }
        });
        
        this.ws.on('error', (error) => {
          console.error('WebSocket错误:', error);
          reject(error);
        });
        
        this.ws.on('close', () => {
          console.log('🔌 WebSocket连接已关闭');
          this.ws = null;
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * 处理WebSocket消息
   */
  handleWebSocketMessage(message) {
    switch (message.type) {
      case 'status':
        console.log('📊 状态更新:', message.data);
        break;
      case 'execution_start':
        console.log('▶️ 开始执行:', message.data.prompt_id);
        break;
      case 'execution_cached':
        console.log('💾 使用缓存结果');
        break;
      case 'executing':
        if (message.data.node) {
          console.log(`⚙️ 执行节点: ${message.data.node}`);
        } else {
          console.log('✅ 执行完成');
        }
        break;
      case 'progress':
        const { value, max } = message.data;
        const percentage = Math.round((value / max) * 100);
        process.stdout.write(`📈 进度: ${percentage}% (${value}/${max})\r`);
        break;
      case 'executed':
        console.log('✨ 节点执行完成:', message.data.node);
        break;
      default:
        console.log('📨 收到消息:', message.type, message.data);
    }
  }

  /**
   * 断开WebSocket连接
   */
  async disconnectWebSocket() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      console.log('🔌 WebSocket连接已断开');
    }
  }

  /**
   * 清理资源
   */
  async cleanup() {
    await this.disconnectWebSocket();
  }
}

// 导出默认实例创建函数
export function createComfyUISDK(options) {
  return new ComfyUISDK(options);
}

// 默认导出
export default ComfyUISDK;