window.__ModuleLoader__.load({
  id: '@lyra_wang/dsh-file-quote-to-input',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    function QuoteFileAction(props) {
      const { absolutePath, sessionId, inputActions, readAll } = props;
      const [busy, setBusy] = React.useState(false);
      const [note, setNote] = React.useState('');

      const onClick = React.useCallback(async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (busy) return;
        setBusy(true);
        setNote('');
        try {
          const r = await readAll(sessionId, absolutePath);
          if (!r.ok) {
            setNote('读取失败');
            setBusy(false);
            setTimeout(() => setNote(''), 3000);
            return;
          }
          const text = r.text;
          if (!text.trim()) {
            setNote('文件是空的');
            setBusy(false);
            setTimeout(() => setNote(''), 3000);
            return;
          }
          const name = String(absolutePath).split('/').pop() || String(absolutePath);
          const preview = text.length > 200 ? text.slice(0, 200) + '…' : text;
          const ok = inputActions.insertQuote(text, {
            label: '引用 ' + name,
            title: String(absolutePath),
            detail: text.split('\n').length + ' 行',
            body: preview
          });
          if (ok) setNote('已引用到输入框');
          else setNote('插入失败');
        } catch (e) {
          setNote('出错：' + (e && e.message ? e.message : String(e)));
        }
        setBusy(false);
        setTimeout(() => setNote(''), 3000);
      }, [busy, absolutePath, sessionId, inputActions, readAll]);

      return h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px' } },
        h('button', {
          type: 'button',
          onClick,
          disabled: busy,
          title: '把右侧这个文件的文字引用到输入框',
          style: {
            fontSize: '12px', padding: '2px 8px', border: '1px solid currentColor',
            borderRadius: '6px', background: 'transparent', color: 'inherit', cursor: 'pointer'
          }
        }, busy ? '读取中…' : '引用到输入框'),
        note ? h('span', { style: { fontSize: '11px', opacity: 0.7 } }, note) : null
      );
    }

    return {
      inject: ['slots', 'remote', 'remote.workspaceFiles'],
      apply(ctx) {
        async function readAll(sessionId, path) {
          let offset = 1;
          const chunks = [];
          for (let i = 0; i < 200; i++) {
            const res = await ctx.remote.workspaceFiles.read(sessionId, path, { offset });
            if (!res || !res.ok) {
              const e = res && res.error;
              return { ok: false, error: (e && (e.message || e.code)) || 'read failed' };
            }
            const v = res.value;
            chunks.push(v.text);
            if (v.eof || !v.lines) break;
            offset = v.offset + v.lines;
          }
          return { ok: true, text: chunks.join('\n') };
        }

        ctx.slots.inject('sidebar.right.tab.document.actions', () =>
          ctx.slots.register({
            name: 'sidebar.right.tab.document.actions',
            id: 'file-quote-to-input',
            order: 100,
            inject: () => ({ readAll }),
          }, QuoteFileAction)
        );
      }
    };
  }
});
