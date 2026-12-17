# 侧边栏视频预览 / Sidebar video preview

在 DSH 的侧边栏文档预览里直接播放 MP4、M4V、MOV、WebM 视频。

- 打开任意一个受支持的视频文件，侧边栏会用 `<video controls>` 显示原生播放器（播放/暂停、进度条、音量、全屏）。
- 通过 `documentPreviews` 注册扩展 `mp4 / m4v / mov / webm`，使用 `bytes-complete` 读取完整字节并以 Blob URL 播放。
- 限制：受 Host `maxFileBytes` 上限（默认 32 MiB）；浏览器不支持的编码（如部分 HEVC/MOV）会显示错误，可用预览页右上角的「打开」交给系统播放器。

安装：Plugins → Add plugin → 选择本目录，或在 DSH 中用 `plugin_manager install_bundle` 指向本目录。
