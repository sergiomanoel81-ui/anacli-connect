import { useEffect, useRef, useState } from 'react'
import { MousePointerClick } from 'lucide-react'

/**
 * Renderiza uma rota do próprio app dentro de um iframe em tamanho real (ex.: 1280×800)
 * e reduz por escala para caber na moldura. A tela continua clicável.
 */
function ScaledScreen({ path, width, height, title }: { path: string; width: number; height: number; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.3)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])

  return (
    <div ref={box} className="group relative w-full overflow-hidden bg-page" style={{ height: height * scale }} onMouseLeave={() => setActive(false)}>
      {/* Enquanto inativa, a tela não captura a rolagem da página. Um clique libera a interação. */}
      {!active && (
        <button
          onClick={() => setActive(true)}
          aria-label={`Interagir com a tela: ${title}`}
          className="absolute inset-0 z-10 flex items-end justify-center bg-transparent pb-4 transition hover:bg-ink/10"
        >
          <span className="flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1.5 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100">
            <MousePointerClick className="size-3.5" /> Clique para usar
          </span>
        </button>
      )}
      <iframe
        name="anacli-tela"
        title={title}
        src={`./#${path}`}
        loading="lazy"
        className="absolute left-0 top-0 origin-top-left border-0"
        style={{ width, height, transform: `scale(${scale})` }}
      />
    </div>
  )
}

/** Altura útil do celular: a tela é renderizada em 390×780 e reduzida até caber na largura da moldura. */
const phoneInner = (width: number) => 24 + ((width - 20) / 390) * 780

export function Phone({ path, title, width = 260 }: { path: string; title: string; width?: number }) {
  return (
    <div className="shrink-0 rounded-[2.6rem] bg-ink p-2.5 shadow-[0_25px_50px_-20px_rgba(0,0,0,.5)]" style={{ width }}>
      <div className="relative overflow-hidden rounded-[2.1rem] bg-white">
        <div className="absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-ink" />
        <div className="pt-6">
          <ScaledScreen key={path} path={path} width={390} height={780} title={title} />
        </div>
      </div>
    </div>
  )
}

/** Conversa de WhatsApp desenhada (não é uma tela do app): mostra como o paciente recebe o link. */
export function WhatsAppPhone({ name, pkg, until, partner, width = 260 }: { name: string; pkg: string; until: string; partner: string; width?: number }) {
  return (
    <div className="shrink-0 rounded-[2.6rem] bg-ink p-2.5 shadow-[0_25px_50px_-20px_rgba(0,0,0,.5)]" style={{ width }}>
      <div className="relative flex flex-col overflow-hidden rounded-[2.1rem] bg-[#efeae2]" style={{ height: phoneInner(width) }}>
        <div className="absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-ink" />
        <div className="flex items-center gap-2 bg-[#075e54] px-3 pb-2.5 pt-7 text-white">
          <span className="flex size-8 items-center justify-center rounded-full bg-white/20 text-xs font-bold">{partner.charAt(0)}</span>
          <div>
            <div className="text-sm font-semibold leading-tight">{partner}</div>
            <div className="text-[10px] text-white/70">online</div>
          </div>
        </div>
        <div className="flex-1 space-y-2 p-3 text-[13px]">
          <div className="max-w-[85%] rounded-lg rounded-tl-none bg-white p-2 shadow-sm">Oi! Como combinamos na consulta, já deixei seus exames encaminhados.</div>
          <div className="max-w-[90%] rounded-lg rounded-tl-none bg-white p-2 shadow-sm">
            Olá, {name}! Seu voucher de exames no Laboratório Anácli está pronto ({pkg}, válido até {until}). Apresente o QR na recepção:
            <div className="mt-1.5 overflow-hidden rounded-md bg-gray-50 ring-1 ring-gray-200">
              <div className="h-1.5 bg-brand" />
              <div className="p-2">
                <div className="font-bold text-ink">Anácli Connect · seu voucher</div>
                <div className="text-[10px] text-gray-500">connect.anacli.com.br</div>
              </div>
            </div>
            <div className="mt-1 text-right text-[9px] text-gray-400">09:41</div>
          </div>
          <div className="ml-auto max-w-[70%] rounded-lg rounded-tr-none bg-[#d9fdd3] p-2 shadow-sm">Recebi, obrigada! Vou amanhã cedo 🙏<div className="text-right text-[9px] text-gray-400">09:43</div></div>
        </div>
        <div className="m-2 rounded-full bg-white px-4 py-2 text-[11px] text-gray-400">Mensagem</div>
      </div>
    </div>
  )
}

export function Monitor({ path, title, url }: { path: string; title: string; url: string }) {
  return (
    <div className="w-full">
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_25px_50px_-25px_rgba(0,0,0,.45)] ring-1 ring-black/10">
        <div className="flex items-center gap-3 border-b border-gray-100 bg-gray-50 px-3 py-2">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-[#ff5f57]" />
            <span className="size-2.5 rounded-full bg-[#febc2e]" />
            <span className="size-2.5 rounded-full bg-[#28c840]" />
          </div>
          <div className="flex-1 truncate rounded-md bg-white px-3 py-1 text-center text-[11px] text-gray-400 ring-1 ring-gray-200">{url}</div>
        </div>
        <ScaledScreen key={path} path={path} width={1280} height={800} title={title} />
      </div>
      <div className="mx-auto h-5 w-24 bg-gradient-to-b from-gray-300 to-gray-200" />
      <div className="mx-auto h-1.5 w-44 rounded-full bg-gray-300" />
    </div>
  )
}
