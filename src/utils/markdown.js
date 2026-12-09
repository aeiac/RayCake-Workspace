/**
 * 轻量安全 Markdown 转 HTML 渲染器（零外部依赖，内置 XSS 转义）
 * 支持：标题(#~######)、粗体、斜体、删除线、行内代码、围栏代码块、引用、
 * 无序/有序列表、任务复选框(- [ ] / - [x])、表格、链接、图片、分割线。
 */

function escapeHtml(str) {
	return String(str)
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;')
}

function sanitizeUrl(url) {
	const trimmed = String(url || '').trim()
	if (/^(https?:|mailto:|\/)/i.test(trimmed)) {
		return escapeHtml(trimmed)
	}
	return '#'
}

function renderInline(text) {
	const codeTokens = []
	let out = escapeHtml(text)

	// 先提取行内代码，避免内部符号被二次替换
	out = out.replace(/`([^`]+)`/g, (_, code) => {
		const idx = codeTokens.length
		codeTokens.push(`<code class="md-inline-code">${code}</code>`)
		return `@@CODE_${idx}@@`
	})

	// 图片 ![alt](url)
	out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
		return `<img class="md-img" src="${sanitizeUrl(url)}" alt="${alt}" />`
	})

	// 链接 [label](url)
	out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
		return `<a class="md-link" href="${sanitizeUrl(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
	})

	// 粗斜体 / 粗体 / 斜体 / 删除线
	out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
	out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
	out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>')
	out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')

	// 还原行内代码
	out = out.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeTokens[Number(idx)] || '')
	return out
}

function isTableSeparator(line) {
	return /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(line)
}

function splitTableRow(line) {
	return line
		.trim()
		.replace(/^\|/, '')
		.replace(/\|$/, '')
		.split('|')
		.map(cell => cell.trim())
}

export function renderMarkdown(source = '') {
	const lines = String(source || '').replace(/\r\n/g, '\n').split('\n')
	const html = []
	let i = 0

	while (i < lines.length) {
		const line = lines[i]

		// 空行
		if (line.trim() === '') {
			i++
			continue
		}

		// 围栏代码块 ```lang
		const fenceMatch = line.match(/^```([\w-]*)\s*$/)
		if (fenceMatch) {
			const lang = escapeHtml(fenceMatch[1] || '')
			const codeLines = []
			i++
			while (i < lines.length && !/^```\s*$/.test(lines[i])) {
				codeLines.push(escapeHtml(lines[i]))
				i++
			}
			i++ // 跳过结束 ```
			const langBadge = lang ? `<span class="md-code-lang">${lang}</span>` : ''
			html.push(`<pre class="md-pre">${langBadge}<code>${codeLines.join('\n')}</code></pre>`)
			continue
		}

		// 分割线 --- / *** / ___
		if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
			html.push('<hr class="md-hr" />')
			i++
			continue
		}

		// 标题 # ~ ######
		const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
		if (headingMatch) {
			const level = headingMatch[1].length
			html.push(`<h${level} class="md-h${level}">${renderInline(headingMatch[2].trim())}</h${level}>`)
			i++
			continue
		}

		// 表格
		if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
			const headers = splitTableRow(line)
			i += 2
			const rows = []
			while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|')) {
				rows.push(splitTableRow(lines[i]))
				i++
			}
			const thead = `<thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`
			const tbody = `<tbody>${rows
				.map(r => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || '')}</td>`).join('')}</tr>`)
				.join('')}</tbody>`
			html.push(`<div class="md-table-wrap"><table class="md-table">${thead}${tbody}</table></div>`)
			continue
		}

		// 引用块 >
		if (/^\s*>\s?/.test(line)) {
			const quoteLines = []
			while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
				quoteLines.push(lines[i].replace(/^\s*>\s?/, ''))
				i++
			}
			html.push(`<blockquote class="md-quote">${quoteLines.map(l => renderInline(l)).join('<br />')}</blockquote>`)
			continue
		}

		// 无序列表 / 任务清单
		if (/^\s*[-*+]\s+/.test(line)) {
			const items = []
			while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
				const raw = lines[i].replace(/^\s*[-*+]\s+/, '')
				const taskMatch = raw.match(/^\[( |x|X)\]\s+(.*)$/)
				if (taskMatch) {
					const checked = taskMatch[1].toLowerCase() === 'x'
					items.push(
						`<li class="md-task-item"><input type="checkbox" disabled ${checked ? 'checked' : ''} /><span>${renderInline(taskMatch[2])}</span></li>`
					)
				} else {
					items.push(`<li>${renderInline(raw)}</li>`)
				}
				i++
			}
			html.push(`<ul class="md-ul">${items.join('')}</ul>`)
			continue
		}

		// 有序列表
		if (/^\s*\d+\.\s+/.test(line)) {
			const items = []
			while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
				const raw = lines[i].replace(/^\s*\d+\.\s+/, '')
				items.push(`<li>${renderInline(raw)}</li>`)
				i++
			}
			html.push(`<ol class="md-ol">${items.join('')}</ol>`)
			continue
		}

		// 普通段落（连续非空且非块级语法行合并）
		const paraLines = []
		while (
			i < lines.length &&
			lines[i].trim() !== '' &&
			!/^```/.test(lines[i]) &&
			!/^(#{1,6})\s+/.test(lines[i]) &&
			!/^\s*>\s?/.test(lines[i]) &&
			!/^\s*[-*+]\s+/.test(lines[i]) &&
			!/^\s*\d+\.\s+/.test(lines[i]) &&
			!/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])
		) {
			paraLines.push(renderInline(lines[i]))
			i++
		}
		html.push(`<p class="md-p">${paraLines.join('<br />')}</p>`)
	}

	return html.join('\n')
}
