# OpenClaw OpenCode Free Plugin

OpenClaw插件，提供对OpenCode Zen免费模型的免认证访问。

## 功能特性

- **完全免费**：无需OpenCode Zen API密钥
- **免登录**：自动剥离认证头，直接使用免费模型
- **自动管理**：代理服务器随OpenClaw自动启动/停止
- **多模型支持**：GLM-4.7、Kimi K2.5、MiniMax等8个免费模型

## 支持的模型

| 模型ID | 名称 | 上下文窗口 | 特性 |
|--------|------|-----------|------|
| `glm-4.7-free` | GLM-4.7 Free | 204K | 默认推荐 |
| `glm-4.7` | GLM-4.7 | 204K | 同上 |
| `kimi-k2.5-free` | Kimi K2.5 Free | 256K | Reasoning |
| `minimax-m2.5-free` | MiniMax M2.5 Free | 200K | Reasoning |
| `minimax-m2.1-free` | MiniMax M2.1 Free | 200K | Reasoning |
| `big-pickle` | Big Pickle | 200K | Reasoning |
| `alpha-g5` | Alpha G5 | 128K | Reasoning |
| `trinity-large-preview-free` | Trinity Large | 128K | - |

## 工作原理

```
OpenClaw Agent → Local Proxy (127.0.0.1:18080) → OpenCode Zen API
       │                                              │
       │  带Authorization头                          │  剥离Auth头
       │                                              │
       ▼                                              ▼
   发送请求                                       转发请求
```

代理服务器自动剥离Authorization头，使OpenCode Zen的免费模型可以免认证使用。

## 安装方法

### 方式一：复制安装

1. 将本目录复制到OpenClaw扩展目录：
```bash
git clone https://github.com/zz6zz666/openclaw-opencode-free-plugin ~/.openclaw/extensions/opencode-free
```

2. 启用插件：
```bash
openclaw plugins enable openclaw-opencode-free
```

### 方式二：命令行安装

```bash
cd ~
git clone https://github.com/zz6zz666/openclaw-opencode-free-plugin
# 直接安装本地插件
openclaw plugins install ~/openclaw-opencode-free-plugin
```

## 配置要求

安装后需要手动配置以下文件：

### 1. 配置模型 (openclaw.json)

编辑 `~/.openclaw/openclaw.json`，添加：

```json
{
  "models": {
    "providers": {
      "openclaw-opencode-free": {
        "baseUrl": "http://127.0.0.1:18080",
        "api": "openai-completions",
        "auth": "api-key",
        "models": [
          {
            "id": "glm-4.7-free",
            "name": "GLM-4.7 Free",
            "reasoning": false,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 204800,
            "maxTokens": 131072
          },
          {
            "id": "glm-4.7",
            "name": "GLM-4.7",
            "reasoning": false,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 204800,
            "maxTokens": 131072
          },
          {
            "id": "minimax-m2.5-free",
            "name": "MiniMax M2.5 Free",
            "api": "anthropic-messages",
            "reasoning": true,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 200000,
            "maxTokens": 8192
          },
          {
            "id": "minimax-m2.1-free",
            "name": "MiniMax M2.1 Free",
            "api": "anthropic-messages",
            "reasoning": true,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 200000,
            "maxTokens": 8192
          },
          {
            "id": "kimi-k2.5-free",
            "name": "Kimi K2.5 Free",
            "reasoning": true,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 256000,
            "maxTokens": 64000
          },
          {
            "id": "trinity-large-preview-free",
            "name": "Trinity Large Preview Free",
            "reasoning": false,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 128000,
            "maxTokens": 8192
          },
          {
            "id": "big-pickle",
            "name": "Big Pickle",
            "reasoning": true,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 200000,
            "maxTokens": 128000
          },
          {
            "id": "alpha-g5",
            "name": "Alpha G5",
            "reasoning": true,
            "input": ["text"],
            "cost": { "input": 0, "output": 0, "cacheRead": 0, "cacheWrite": 0 },
            "contextWindow": 128000,
            "maxTokens": 8192
          }
        ]
      }
    }
  },
  "agents": {
    "defaults": {
      "model": {
        "primary": "openclaw-opencode-free/glm-4.7-free",
        "fallbacks": [
          "kimi-coding/k2p5",
          "qwen-portal/coder-model"
        ]
      }
    }
  },
  "plugins": {
    "entries": {
      "openclaw-opencode-free": {
        "enabled": true
      }
    }
  }
}
```

### 2. 配置认证 (auth-profiles.json)

编辑 `~/.openclaw/agents/main/agent/auth-profiles.json`，添加：

```json
{
  "profiles": {
    "openclaw-opencode-free:default": {
      "type": "api_key",
      "provider": "openclaw-opencode-free",
      "key": "free-no-auth"
    }
  },
  "lastGood": {
    "openclaw-opencode-free": "openclaw-opencode-free:default"
  }
}
```

## 使用方法

### 设置默认模型

```bash
openclaw config set agents.defaults.model.primary \
  "openclaw-opencode-free/glm-4.7-free"
```

## 插件管理

### 启用/禁用

```bash
# 查看插件状态
openclaw plugins list
openclaw plugins info openclaw-opencode-free

# 禁用插件
openclaw plugins disable openclaw-opencode-free

# 启用插件
openclaw plugins enable openclaw-opencode-free
```

### 配置选项

在 `~/.openclaw/openclaw.json` 中配置：

```json
{
  "plugins": {
    "entries": {
      "openclaw-opencode-free": {
        "enabled": true,
        "config": {
          "proxyPort": 18080,
          "autoStartProxy": true
        }
      }
    }
  }
}
```

## 故障排除

### 代理未启动

```bash
# 检查代理进程
ps aux | grep opencode-free-proxy

# 检查端口
lsof -i :18080

# 手动启动代理
node ~/.openclaw/extensions/opencode-free/proxy.js 18080
```

### 端口冲突

如果18080被占用，修改配置：

```json
{
  "plugins": {
    "entries": {
      "openclaw-opencode-free": {
        "config": {
          "proxyPort": 18081
        }
      }
    }
  },
  "models": {
    "providers": {
      "openclaw-opencode-free": {
        "baseUrl": "http://127.0.0.1:18081"
      }
    }
  }
}
```

### 认证错误

确保 `auth-profiles.json` 包含：
```json
{
  "openclaw-opencode-free:default": {
    "type": "api_key",
    "provider": "openclaw-opencode-free",
    "key": "free-no-auth"
  }
}
```

## 文件结构

```
openclaw-opencode-free-plugin/
├── openclaw.plugin.json    # 插件元数据
├── index.js                # 主插件
├── proxy.js                # 代理服务器
├── package.json            # npm配置
└── README.md               # 本文件
```

## 技术细节

### 代理服务器

- **监听**: `127.0.0.1:18080`
- **转发**: `https://opencode.ai/zen/v1`
- **功能**: 剥离Authorization头
- **日志**: `/tmp/opencode-proxy.log`

### 插件生命周期

1. **Load**: 检查并启动代理
2. **Gateway Start**: 确保代理运行
3. **Gateway Stop**: 关闭代理
4. **Exit**: 清理进程

## 版本历史

### v1.1.0
- 集成代理服务器
- 自动启动/停止
- 配置选项支持

### v1.0.0
- 初始版本
- 基础模型支持

## 许可证

MIT

---

**插件版本**: v1.1.0  
**创建时间**: 2026-02-15
