import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import Icon from '../../components/Icon'
import type { Vehicle } from '../../data/dashboard'
import type { LonLat } from '../../data/geo'
import { VideoPlayer } from './VehicleHistory'
import { CLIP_SEC, currentWork, removeCurrentClip, requestClip, stopClip, useWorkVideo } from './workVideoStore'
import type { Clip } from './workVideoStore'

// 재생 중인 영상의 촬영 구간 — 지도에 강조선·재생 위치로 표시한다
export interface ClipView {
  key: string
  path: LonLat[]
  pos: number // 재생 위치 0~1
}
// v=null 이면 key 의 표시를 지운다 (다른 플레이어가 차지했으면 그대로 둔다)
export type OnClipView = (v: ClipView | null, key: string) => void

// UI-001-04-04 진행 중인 작업 > 작업 영상 (시안 A v2 · 카드 일체형 인라인 재생)
export default function WorkVideo({ vehicle, onClipView, onExpand }: { vehicle: Vehicle; onClipView?: OnClipView; onExpand: (clip: Clip) => void }) {
  const d = useWorkVideo()
  const w = currentWork(d, vehicle.name)
  const loading = w.req === 'loading'

  const overlay =
    w.req === 'loading' ? (
      <div className="wv__state" role="status">
        <span className="wv__spin"><Icon name="loader" size={28} /></span>
        <b>차량에서 영상을 받는 중…</b>
        <i className="wv__bar" aria-hidden />
        <button className="btn btn--sm btn--blue" onClick={() => stopClip(vehicle.name)}><Icon name="close" />수신 중지</button>
      </div>
    ) : w.req === 'fail' ? (
      <div className="wv__state" role="alert">
        <span className="wv__err"><Icon name="alert-circle" size={28} /></span>
        <b>영상을 받지 못했어요</b>
        <small>차량 단말 응답 없음</small>
        <button className="btn btn--sm btn--blue" onClick={() => requestClip(vehicle)}><Icon name="refresh" />다시 요청</button>
      </div>
    ) : null

  return (
    <div className="wv">
      <div className="wv__head">
        <Icon name="video" size={16} />
        <b>작업 영상</b>
        <em>{w.clips.length}</em>
        <button className="btn btn--sm btn--primary" disabled={loading} onClick={() => requestClip(vehicle)}>
          <Icon name={loading ? 'loader' : 'video'} />
          {loading ? '수신 중…' : '작업 영상 호출'}
        </button>
      </div>
      {(w.clips.length > 0 || overlay) && (
        <ClipViewer
          clips={w.clips}
          scope={`now:${vehicle.name}`}
          overlay={overlay}
          pending={loading}
          autoPlayId={w.fresh}
          onDelete={(id) => removeCurrentClip(vehicle.name, id)}
          onClipView={onClipView}
          onExpand={onExpand}
        />
      )}
    </div>
  )
}

interface ClipViewerProps {
  clips: Clip[] // 최신순
  scope: string
  overlay?: ReactNode // 수신 중·실패 — 플레이어 자리에 대신 표시
  pending?: boolean // 썸네일 줄 맨 앞에 수신 중 칩
  autoPlayId?: number | null
  onDelete: (id: number) => void
  onClipView?: OnClipView
  onExpand: (clip: Clip) => void
}
// 플레이어 + 저장된 영상 썸네일 + 삭제 확인 — 진행 중인 작업과 작업 이력 펼침에서 함께 쓴다
export function ClipViewer({ clips, scope, overlay, pending, autoPlayId, onDelete, onClipView, onExpand }: ClipViewerProps) {
  const [sel, setSel] = useState<number | null>(clips[0]?.id ?? null)
  const [confirm, setConfirm] = useState<number | null>(null)
  // 이 화면을 보는 동안 영상이 도착하면 그 영상으로 바꿔 자동 재생 (다시 열었을 때는 자동 재생하지 않음)
  const [seenFresh, setSeenFresh] = useState(autoPlayId)
  const [autoId, setAutoId] = useState<number | null>(null)
  if (autoPlayId !== seenFresh) {
    setSeenFresh(autoPlayId)
    if (autoPlayId != null) {
      setSel(autoPlayId)
      setAutoId(autoPlayId)
    }
  }
  const clip = clips.find((c) => c.id === sel) ?? clips[0]
  const key = `${scope}:${clip?.id ?? '-'}`
  const hasPlayer = !overlay && !!clip
  // 플레이어가 닫히거나 다른 영상으로 바뀌면 지도 표시를 지운다
  useEffect(() => () => onClipView?.(null, key), [key, hasPlayer, onClipView])

  return (
    <>
      {overlay ?? (clip && (
        <VideoPlayer
          key={clip.id}
          duration={CLIP_SEC}
          autoPlay={clip.id === autoId}
          onExpand={() => onExpand(clip)}
          onState={(pos, playing) => {
            // 재생을 시작한 뒤부터 지도에 촬영 구간 표시
            if (playing || pos > 0) onClipView?.({ key, path: clip.path, pos: pos / CLIP_SEC }, key)
          }}
        />
      ))}
      <div className="clips" role="list" aria-label="저장된 작업 영상 (최신순)">
        {pending && (
          <div className="clip pending" role="listitem">
            <span className="clip__th"><Icon name="loader" size={16} /></span>
            <small>수신 중…</small>
          </div>
        )}
        {clips.map((c) => {
          const on = !overlay && c.id === clip?.id
          return (
            <div key={c.id} className={`clip${on ? ' on' : ''}`} role="listitem">
              <button className="clip__btn" onClick={() => { setSel(c.id); setConfirm(null) }} aria-pressed={on} aria-label={`${c.at} 영상 재생`}>
                <span className="clip__th"><span className="clip__play" aria-hidden /></span>
                <small>{c.at}</small>
              </button>
              {on && (
                <button className="clip__del" onClick={() => setConfirm(c.id)} aria-label={`${c.at} 영상 삭제`} title="삭제">
                  <Icon name="trash" size={12} />
                </button>
              )}
              {confirm === c.id && (
                <div className="clip-confirm" role="dialog" aria-label="영상 삭제 확인">
                  <b>이 영상을 삭제할까요?</b>
                  <small>삭제하면 작업 이력에서도 볼 수 없어요.</small>
                  <div>
                    <button className="btn btn--sm btn--outline" onClick={() => setConfirm(null)}>취소</button>
                    <button className="btn btn--sm btn--primary" onClick={() => { setConfirm(null); onDelete(c.id) }}>삭제</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
