// gomuks - A Matrix client written in Go.
// Copyright (C) 2026 Tulir Asokan
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.
import React, { CSSProperties, use, useCallback, useEffect, useRef, useState } from "react"
import { LightboxContext } from "../../modal"
import VolumeOffIcon from "@/icons/volume-off.svg?react"
import VolumeUpIcon from "@/icons/volume-up.svg?react"

// Only one sticker plays sound at a time: starting one stops the previous.
let stopActiveSticker: (() => void) | null = null

interface StickerWithAudioProps {
	src?: string
	audioURL: string
	style: CSSProperties
	alt: string
	className?: string
	onLoad?: () => void
	onError: () => void
}

const StickerWithAudio = ({ src, audioURL, style, alt, className, onLoad, onError }: StickerWithAudioProps) => {
	const [playing, setPlaying] = useState(false)
	const [restartCount, setRestartCount] = useState(0)
	const audioRef = useRef<HTMLAudioElement | null>(null)
	const startPending = useRef(false)

	const stop = useCallback(() => {
		startPending.current = false
		audioRef.current?.pause()
		setPlaying(false)
	}, [])

	useEffect(() => () => {
		startPending.current = false
		const audio = audioRef.current
		if (audio) {
			audio.pause()
			audio.removeAttribute("src")
			audio.load()
			audioRef.current = null
		}
		if (stopActiveSticker === stop) {
			stopActiveSticker = null
		}
	}, [audioURL, stop])

	const startAudio = () => {
		if (!startPending.current || !audioRef.current) {
			return
		}
		startPending.current = false
		audioRef.current.currentTime = 0
		audioRef.current.play().catch(err => {
			console.warn("Failed to play sticker audio", err)
			stop()
		})
	}

	const onClickToggle = (evt: React.MouseEvent<HTMLButtonElement>) => {
		evt.stopPropagation()
		if (playing) {
			stop()
			if (stopActiveSticker === stop) {
				stopActiveSticker = null
			}
			return
		}
		if (stopActiveSticker && stopActiveSticker !== stop) {
			stopActiveSticker()
		}
		stopActiveSticker = stop
		if (!audioRef.current) {
			const audio = new Audio(audioURL)
			audio.loop = true
			audio.preload = "auto"
			audioRef.current = audio
		}
		audioRef.current.pause()
		startPending.current = true
		setPlaying(true)
		// A new URL forces the browser to decode the image again, so the animation restarts from
		// the first frame. The audio starts once that load completes to keep both in sync.
		setRestartCount(count => count + 1)
	}

	let imgSrc = src
	if (src && restartCount > 0) {
		imgSrc = `${src}${src.includes("?") ? "&" : "?"}sticker_restart=${restartCount}`
	}
	const label = playing ? "Mute sticker sound" : "Play sticker sound"
	return <>
		<img
			onLoad={() => {
				startAudio()
				onLoad?.()
			}}
			onError={() => {
				startAudio()
				onError()
			}}
			loading="lazy"
			style={style}
			src={imgSrc}
			alt={alt}
			title={alt}
			onClick={use(LightboxContext)}
			className={className}
		/>
		<button
			className={`sticker-audio-toggle${playing ? " playing" : ""}`}
			onClick={onClickToggle}
			title={label}
			aria-label={label}
			aria-pressed={playing}
		>
			{playing ? <VolumeUpIcon/> : <VolumeOffIcon/>}
		</button>
	</>
}

export default StickerWithAudio
