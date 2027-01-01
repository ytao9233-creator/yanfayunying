# 海盐蓝鲸鱼助手 · Vue 3.5+

支持 PC 和触屏。无 BOE、路由、状态管理或网络服务依赖。图标已内嵌。建议在根布局挂载一次。

## 安装

将 sea-salt-assistant-1.0.0.tgz 放到项目 vendor 目录并提交到版本库，执行以下命令。

```sh
npm install ./vendor/sea-salt-assistant-1.0.0.tgz
```

在 Vue 页面导入组件及样式。

```vue
<script setup>
import SeaSaltAssistant from 'sea-salt-assistant'
import 'sea-salt-assistant/style.css'
function openChat() {
  // 在这里调用业务系统的对话框或侧栏
  console.log('打开助手')
}
</script>
<template>
  <SeaSaltAssistant @open="openChat" />
</template>
```

## 自定义

- theme 传 light（默认）或 dark。由宿主传入当前主题。icon 支持图片 URL，title 默认为海盐蓝助手。
- size 默认 36，expanded-size 默认 56。right 默认 0，bottom 默认 24，max-travel 默认 320。尺寸单位均为 px，传数字时使用冒号绑定。z-index 默认 950，面板高一层。
- 悬停或触摸放大。拖动超过 6 px 后松开不会触发点击。可在右下区域双向拖动，区域受视口宽高的 40% 和最大行程限制。方向键可微调。
- 窗口纵向滚动时复位。默认也监听所有嵌套滚动区，排除内置面板。传 scroll-root=".main" 可将嵌套监听范围限定到指定容器及其后代。横向滚动不复位。
- @open 用于唤起自有助手。@reset 在组件实际复位时触发，可用模板 ref 调用 reset()。自有弹窗的显示和关闭由业务侧控制。
- 传入 items 后启用内置搜索。每项含数字 id、字符串 label，可选 terms 字符串及 favorite 布尔值。支持 placeholder、v-model 控制面板、@select 获取数字 id。搜索只过滤本地数据。Escape 关闭面板。

```vue
<SeaSaltAssistant theme="dark" :size="40" :expanded-size="64"
  :items="[{id:1,label:'项目管理'}]" @select="goToProject" />
```

源码包内 examples/App.vue 演示两种模式，可替换 Vite Vue 项目的 App.vue。也可直接复制 SeaSaltAssistant.vue、assistant.css、tokens.css、sea-salt.png 到同一目录，用相对路径导入 .vue 文件，此时无需单独导入样式。重新打包请使用 Node 22.12+，在源码目录执行 npm install、npm run build、npm pack。
