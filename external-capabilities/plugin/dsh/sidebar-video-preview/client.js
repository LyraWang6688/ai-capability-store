window.__ModuleLoader__.load({
  id: '@lyra_wang/dsh-sidebar-video-preview',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'localVideoPreview'
    const VIDEO_ID = '@lyra_wang/dsh-sidebar-video-preview/video'
    const EXTENSIONS = ['mp4', 'm4v', 'mov', 'webm']

    const zh = {
      title: '视频',
      loading: '视频加载中…',
      failed: '这个视频无法播放。可能是浏览器不支持它的编码，请点右上角的「打开」用系统播放器看。',
      hint: '用播放器控件播放、暂停、调音量或全屏。'
    }
    const en = {
      title: 'Video',
      loading: 'Loading video…',
      failed: 'This video could not be played. The browser may not support its codec; use Open in the header to launch the system player.',
      hint: 'Use the player controls to play, pause, adjust volume, or go fullscreen.'
    }

    function mediaTypeOf(address) {
      const s = String(address || '').split(/[?#]/)[0].toLowerCase()
      if (s.endsWith('.webm')) return 'video/webm'
      if (s.endsWith('.mov')) return 'video/quicktime'
      return 'video/mp4'
    }

    function VideoBody(props) {
      const content = props.content
      const data = content && content.kind === 'bytes' ? content.data : undefined
      const [url, setUrl] = React.useState(null)
      const [failed, setFailed] = React.useState(false)
      const mime = mediaTypeOf(props.resourceAddress)

      React.useEffect(() => {
        if (!data || !data.byteLength) return undefined
        setFailed(false)
        const blob = new Blob([data], { type: mime })
        const next = URL.createObjectURL(blob)
        setUrl(next)
        return () => { URL.revokeObjectURL(next); setUrl(null) }
      }, [data, mime])

      const t = props.t || ((k) => k)
      if (!data || !data.byteLength) {
        return h('div', { role: 'status', style: { padding: 20, opacity: 0.7 } }, t('loading'))
      }
      if (failed) {
        return h('div', { role: 'alert', style: { padding: 20, lineHeight: 1.6, opacity: 0.85 } }, t('failed'))
      }
      if (!url) {
        return h('div', { role: 'status', style: { padding: 20, opacity: 0.7 } }, t('loading'))
      }
      return h('div', {
        style: { padding: 16, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, boxSizing: 'border-box' }
      },
        h('video', {
          key: url, src: url, controls: true, playsInline: true, preload: 'metadata',
          onError: () => setFailed(true),
          'aria-label': t('title'),
          style: { width: '100%', maxHeight: 'calc(100vh - 190px)', borderRadius: 14, background: '#000', outline: 'none' }
        }),
        h('div', { style: { fontSize: 12, opacity: 0.62, textAlign: 'center' } }, t('hint'))
      )
    }

    return {
      inject: ['slots', 'documentPreviews', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'local-video: dictionaries')
        ctx.effect(() => ctx.documentPreviews.register({
          id: VIDEO_ID,
          extensions: EXTENSIONS,
          binaryExtensions: EXTENSIONS,
          priority: 'extension',
          title: () => t('title'),
          loading: 'bytes-complete',
          wrap: false
        }), 'local-video: metadata')
        ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({
          name: 'sidebar.right.tab.document', key: VIDEO_ID, locale: NS
        }, VideoBody)), 'local-video: body')
      }
    }
  }
})