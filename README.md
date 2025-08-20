# ComfyUI Node.js SDK 项目

这个项目包含了三种不同的 ComfyUI Node.js 实现方案，已经按照实现方式进行了分类整理。

## 项目结构

```
test-comfy/
├── sdk-v1/                    # 第一版SDK实现
│   ├── ComfyUINode.js         # 核心SDK类
│   ├── example_usage.js       # 使用示例
│   ├── test_comfyui_node.js   # 测试脚本
│   └── README.md              # SDK文档
├── sdk-v2/                    # 第二版SDK实现
│   ├── comfyui-sdk.js         # 核心SDK类
│   └── example-usage.js       # 使用示例
├── third-party/               # 基于第三方库的实现
│   ├── demo.js                # CommonJS版本示例
│   └── run_workflow.js        # ES模块版本示例
├── example/                   # 其他示例文件
├── api.json                   # ComfyUI工作流配置
├── package.json               # 项目配置
└── README.md                  # 项目说明
```

## 三种实现方案

### SDK-V1 (sdk-v1/)
- **文件**: `ComfyUINode.js`
- **特点**: 基于原生HTTP请求和WebSocket实现
- **适用场景**: 需要完全控制底层通信的场景
- **运行**: `npm run sdk-v1:example` 或 `npm run sdk-v1:test`

### SDK-V2 (sdk-v2/)
- **文件**: `comfyui-sdk.js`
- **特点**: 更完善的SDK实现，支持轮询和WebSocket两种模式
- **适用场景**: 生产环境使用，功能更完整
- **运行**: `npm run sdk-v2:example` 或其他 `sdk-v2:*` 脚本

### Third-Party (third-party/)
- **依赖**: `@stable-canvas/comfyui-client`
- **特点**: 基于成熟的第三方库实现
- **适用场景**: 快速集成，减少维护成本
- **运行**: `npm run third-party:demo` 或 `npm run third-party:workflow`

## 可用脚本

### SDK-V1 相关
- `npm run sdk-v1:example` - 运行SDK-V1示例
- `npm run sdk-v1:test` - 运行SDK-V1测试

### SDK-V2 相关
- `npm run sdk-v2:example` - 运行SDK-V2示例
- `npm run sdk-v2:test-upload` - 测试图片上传
- `npm run sdk-v2:test-workflow` - 测试工作流执行
- `npm run sdk-v2:run-all-examples` - 运行所有示例

### Third-Party 相关
- `npm run third-party:demo` - 运行第三方库示例(CommonJS)
- `npm run third-party:workflow` - 运行第三方库示例(ES模块)

## 使用建议

1. **新项目**: 推荐使用 SDK-V2，功能最完整
2. **快速原型**: 推荐使用 Third-Party 方案
3. **特殊需求**: 可以参考 SDK-V1 进行定制开发

## 配置说明

所有实现都需要配置 ComfyUI 服务器地址，请在对应的示例文件中修改服务器配置。