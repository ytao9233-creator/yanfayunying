/**
 * 固定列滚动阴影。
 *
 * 阴影只在「这一侧确实还有内容没滚出来」时才显示：滚到最左端时左列没有阴影，
 * 滚到最右端时右列没有阴影，整张表放得下时两侧都没有阴影。
 *
 * 用法：把指令挂在滚动容器上，容器会拿到两个类，CSS 据此控制伪元素透明度：
 *   .can-scroll-left  —— 左侧还有被遮住的内容（左侧固定列需要投影）
 *   .can-scroll-right —— 右侧还有被遮住的内容（右侧固定列需要投影）
 */
type ScrollShadowEl = HTMLElement & {
  __scrollShadowHandler__?: () => void
  __scrollShadowObserver__?: ResizeObserver
}

function sync(el: ScrollShadowEl) {
  const max = el.scrollWidth - el.clientWidth
  // 1px 容差：亚像素排版会让 scrollLeft 出现 .5 的零头
  el.classList.toggle('can-scroll-left', el.scrollLeft > 1)
  el.classList.toggle('can-scroll-right', max > 1 && el.scrollLeft < max - 1)
}

export const vStickyShadow = {
  mounted(el: ScrollShadowEl) {
    const handler = () => sync(el)
    el.__scrollShadowHandler__ = handler
    el.addEventListener('scroll', handler, { passive: true })
    const observer = new ResizeObserver(handler)
    observer.observe(el)
    el.__scrollShadowObserver__ = observer
    requestAnimationFrame(handler)
  },
  updated(el: ScrollShadowEl) {
    // 翻页 / 筛选后内容宽度变了，容器尺寸没变，ResizeObserver 不会触发，这里补一次
    sync(el)
  },
  unmounted(el: ScrollShadowEl) {
    if (el.__scrollShadowHandler__) el.removeEventListener('scroll', el.__scrollShadowHandler__)
    el.__scrollShadowObserver__?.disconnect()
    delete el.__scrollShadowHandler__
    delete el.__scrollShadowObserver__
  },
}
