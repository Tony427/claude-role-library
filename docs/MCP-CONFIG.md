# Claude Role Library - MCP Configuration

## Claude Desktop 設定

在 `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) 或對應的設定檔中加入：

```json
{
  "mcpServers": {
    "claude-role-library": {
      "command": "bun",
      "args": ["run", "/path/to/claude-role-library/src/index.ts"]
    }
  }
}
```

## Claude Code CLI 設定

在專案根目錄的 `.mcp.json` 或全域的 `~/.config/claude-code/mcp.json` 中加入：

```json
{
  "mcpServers": {
    "claude-role-library": {
      "command": "bun",
      "args": ["run", "/path/to/claude-role-library/src/index.ts"]
    }
  }
}
```

## 從 npm 安裝後的設定 (未來)

```json
{
  "mcpServers": {
    "claude-role-library": {
      "command": "npx",
      "args": ["claude-role-library"]
    }
  }
}
```

## 可用的 Tools

### 角色管理
| Tool | 說明 |
|------|------|
| `roles_list` | 列出所有角色 |
| `roles_search` | 搜尋角色 |
| `roles_get` | 取得角色詳情 |
| `roles_use` | 套用角色到 session |
| `roles_add` | 新增角色 |
| `roles_remove` | 移除角色 |
| `roles_current` | 查看當前角色 |
| `roles_clear` | 清除當前角色 |

### 收藏管理
| Tool | 說明 |
|------|------|
| `favorites_list` | 列出收藏 |
| `favorites_add` | 加入收藏 |
| `favorites_remove` | 移除收藏 |

### 來源管理
| Tool | 說明 |
|------|------|
| `sources_list` | 列出所有來源 |
| `sources_add` | 新增來源 (GitHub/URL) |
| `sources_remove` | 移除來源 |
| `sources_enable` | 啟用來源 |
| `sources_disable` | 停用來源 |
| `sources_import_all` | 從來源批次匯入角色 |
| `sources_index` | 建立/更新來源索引（用於搜尋） |

### 同步功能
| Tool | 說明 |
|------|------|
| `roles_import` | 從 URL 匯入單一角色 |
| `roles_check_updates` | 檢查角色更新 |
| `roles_sync` | 同步角色到最新版本 |

## 可用的 Resources

| URI | 說明 |
|-----|------|
| `claude-role-library://active-role` | 當前角色的 prompt 內容 |

## 可用的 Prompts

| Name | 說明 |
|------|------|
| `select-role` | 互動式選擇角色 |
| `transform-preview` | 預覽 prompt 轉換結果 |
| `analyze-prompt` | 分析 prompt 並給建議 |
| `transform-preview` | 預覽 prompt 轉換結果 |
| `analyze-prompt` | 分析 prompt 並給改善建議 |
