# ComfyUINode 工具类

基于 ComfyUI 官方文档封装的 Node.js 工具类，提供图片上传和 prompt 工作流执行功能。

## 功能特性

1. **图片上传** - 支持上传图片到 ComfyUI 服务器
2. **工作流执行** - 执行 JSON 格式的 prompt 工作流，支持实时进度监控和结果轮询
3. **WebSocket 通信** - 实时接收执行状态和进度更新
4. **错误处理** - 完善的错误处理和超时机制
5. **结果获取** - 自动获取生成的图片和执行结果

## 安装依赖

```bash
npm install axios form-data ws uuid
```

## 基本使用

### 1. 导入和初始化

```javascript
import { ComfyUINode } from './ComfyUINode.js';

// 创建实例（替换为你的 ComfyUI 服务器地址）
const comfyNode = new ComfyUINode('localhost:8188');
```

### 2. 上传图片

```javascript
import fs from 'fs';

async function uploadImage() {
  // 读取图片文件
  const imageBuffer = fs.readFileSync('./image.png');
  
  // 上传图片
  const result = await comfyNode.uploadImage(imageBuffer, 'image.png');
  
  if (result.success) {
    console.log('上传成功:', result.data);
  } else {
    console.error('上传失败:', result.error);
  }
}
```

### 3. 执行 Prompt 工作流

```javascript
async function executeWorkflow() {
  // 定义 prompt JSON（从 ComfyUI 导出的工作流）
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
      "class_type": "KSampler"
    },
    // ... 更多节点配置
  };
  
  // 执行工作流
  const result = await comfyNode.executePromptWorkflow(promptJson);
  
  if (result.success) {
    console.log('执行成功!');
    console.log('Prompt ID:', result.prompt_id);
    
    // 处理生成的图片
    if (result.outputs) {
      for (const [nodeId, nodeOutput] of Object.entries(result.outputs)) {
        if (nodeOutput.images) {
          nodeOutput.images.forEach((image, index) => {
            // 保存图片
            fs.writeFileSync(`output_${nodeId}_${index}.png`, image.buffer);
          });
        }
      }
    }
  } else {
    console.error('执行失败:', result.error);
  }
}
```

## API 参考

### 构造函数

```javascript
new ComfyUINode(serverEndpoint, clientId)
```

- `serverEndpoint` (string): ComfyUI 服务器地址，格式为 `host:port`
- `clientId` (string, 可选): 客户端 ID，默认自动生成

### 主要方法

#### uploadImage(imageBuffer, filename, overwrite)

上传图片到服务器。

**参数:**
- `imageBuffer` (Buffer): 图片数据
- `filename` (string): 文件名
- `overwrite` (boolean, 可选): 是否覆盖已存在文件，默认 true

**返回值:**
```javascript
{
  success: boolean,
  data?: any,        // 服务器响应数据
  error?: string,    // 错误信息
  message: string    // 状态消息
}
```

#### executePromptWorkflow(promptJson, options)

执行 prompt 工作流，这是一个完整的异步流程。

**参数:**
- `promptJson` (Object): JSON 格式的 prompt 配置
- `options` (Object, 可选): 执行选项
  - `avoidCache` (boolean): 是否避免缓存，默认 true

**返回值:**
```javascript
{
  success: boolean,
  prompt_id?: string,     // Prompt ID
  outputs?: Object,       // 输出结果
  history?: Object,       // 执行历史
  error?: string,         // 错误信息
  message: string         // 状态消息
}
```

**缓存处理:**
默认情况下，该方法会自动修改 prompt 中的 seed 参数来避免 ComfyUI 的缓存机制，确保每次执行都会重新生成结果。如果你希望使用缓存（例如测试相同参数的一致性），可以设置 `avoidCache: false`。

#### 其他方法

- `queuePrompt(prompt)` - 提交 prompt 到队列
- `getHistory(promptId)` - 获取执行历史
- `getImage(filename, subfolder, type)` - 获取生成的图片
- `getQueueStatus()` - 获取队列状态
- `interrupt()` - 中断当前执行
- `connect()` - 建立 WebSocket 连接
- `disconnect()` - 断开 WebSocket 连接

## 工作流程

`executePromptWorkflow` 方法的完整执行流程：

1. **建立连接** - 创建 WebSocket 连接用于实时通信
2. **提交任务** - 将 prompt 提交到 ComfyUI 执行队列
3. **监听进度** - 通过 WebSocket 实时接收执行状态和进度
4. **等待完成** - 轮询等待工作流执行完成
5. **获取结果** - 自动获取生成的图片和执行历史
6. **清理连接** - 断开 WebSocket 连接

## 错误处理

所有方法都返回统一的响应格式，包含 `success` 字段指示操作是否成功：

```javascript
const result = await comfyNode.uploadImage(buffer, 'test.png');

if (result.success) {
  // 操作成功
  console.log('Success:', result.data);
} else {
  // 操作失败
  console.error('Error:', result.error);
}
```

## 缓存问题解决

### 问题描述
ComfyUI 会缓存相同的 prompt 执行结果。如果你多次执行相同的工作流，第一次会正常生成图片，但后续执行会直接返回缓存的结果，导致看起来"瞬间完成"。

### 解决方案
本工具类默认会自动处理这个问题：

```javascript
// 默认行为：自动避免缓存
const result = await comfyNode.executePromptWorkflow(promptJson);

// 如果确实需要使用缓存
const result = await comfyNode.executePromptWorkflow(promptJson, { avoidCache: false });
```

工具类会自动：
1. 检测 prompt 中包含 `seed` 参数的节点
2. 为这些节点生成新的随机 seed 值
3. 确保每次执行都会重新生成结果

### 手动处理缓存
如果你需要手动控制缓存行为，可以在调用前修改 prompt：

```javascript
// 手动修改 seed 来避免缓存
function modifySeed(promptJson) {
  const newSeed = Math.floor(Math.random() * 1000000000000000);
  
  for (const nodeId in promptJson) {
    const node = promptJson[nodeId];
    if (node.inputs && typeof node.inputs.seed !== 'undefined') {
      node.inputs.seed = newSeed;
    }
  }
  
  return promptJson;
}

const modifiedPrompt = modifySeed(originalPrompt);
const result = await comfyNode.executePromptWorkflow(modifiedPrompt, { avoidCache: false });
```

## 注意事项

1. **服务器地址**: 确保 ComfyUI 服务器正在运行并且地址正确
2. **Prompt 格式**: prompt JSON 必须符合 ComfyUI 的格式要求
3. **超时设置**: 工作流执行有 5 分钟超时限制
4. **内存管理**: 大图片处理时注意内存使用
5. **并发限制**: 建议避免同时执行多个工作流
6. **缓存行为**: 默认会自动避免缓存，如需使用缓存请明确设置

## 示例文件

查看 `example_usage.js` 文件获取更多使用示例，包括：
- 图片上传示例
- 工作流执行示例
- 队列状态查询
- 从 JSON 文件加载工作流

## 基于的 ComfyUI API

本工具类基于以下 ComfyUI API 端点：
- `/upload/image` - 图片上传
- `/prompt` - 提交 prompt
- `/ws` - WebSocket 通信
- `/history` - 获取执行历史
- `/view` - 获取图片
- `/queue` - 队列管理
- `/interrupt` - 中断执行

更多信息请参考 [ComfyUI 官方文档](https://docs.comfy.org/development/comfyui-server/comms_routes)。