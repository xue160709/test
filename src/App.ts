declare global {
  interface Window {
    electronAPI: {
      getApiKey: () => Promise<string>
      captureScreen: () => Promise<string | null>
      saveScreenshot: (dataUrl: string) => Promise<string | null>
      callMiniMaxLLM: (params: { prompt: string; systemPrompt?: string }) => Promise<{ content?: string; error?: string }>
    }
  }
}

type QuestionStep = 'age' | 'lifeStage' | 'confusion' | 'done'

interface QuestionnaireState {
  currentStep: QuestionStep
  age: string | null
  lifeStage: string | null
  confusion: string | null
}

interface BaZiData {
  year: string
  month: string
  day: string
  hour: string
  ganzi: {
    year: string
    month: string
    day: string
    hour: string
  }
  wuxing: {
    metal: number
    wood: number
    water: number
    fire: number
    earth: number
  }
}

interface FortuneCache {
  timestamp: number
  content: string
}

const CACHE_DURATION = 30 * 60 * 1000 // 30分钟缓存

class App {
  private state: QuestionnaireState = {
    currentStep: 'age',
    age: null,
    lifeStage: null,
    confusion: null
  }

  private baZiData: BaZiData | null = null

  mount(selector: string) {
    const root = document.querySelector(selector)
    if (!root) return
    this.render(root as HTMLElement)
  }

  private render(container: HTMLElement) {
    container.innerHTML = ''
    container.appendChild(this.createHomeView())
  }

  private createHomeView(): HTMLElement {
    const wrapper = document.createElement('div')
    wrapper.className = 'container flex-col flex-center gap-20'
    wrapper.style.minHeight = '100vh'
    wrapper.style.padding = '40px 20px'

    // Logo/Title
    const title = document.createElement('h1')
    title.className = 'glow-text'
    title.textContent = '八字通'
    title.style.color = 'var(--accent-green)'
    title.style.fontSize = '48px'
    wrapper.appendChild(title)

    const slogan = document.createElement('p')
    slogan.className = 'text-secondary'
    slogan.textContent = '命理小白的第一款算命工具'
    wrapper.appendChild(slogan)

    // Main action cards
    const cardsContainer = document.createElement('div')
    cardsContainer.className = 'flex-col gap-12'
    cardsContainer.style.width = '400px'

    // Guide questionnaire card
    const guideCard = this.createCard(
      '引导问卷',
      '回答几个问题，获取个性化命盘解读',
      () => this.startGuide()
    )
    cardsContainer.appendChild(guideCard)

    // Quick input card
    const quickCard = this.createCard(
      '快速排盘',
      '直接输入出生信息，快速查看命盘',
      () => this.startQuickInput()
    )
    cardsContainer.appendChild(quickCard)

    wrapper.appendChild(cardsContainer)

    return wrapper
  }

  private createCard(
    title: string,
    description: string,
    onClick: () => void
  ): HTMLElement {
    const card = document.createElement('div')
    card.className = 'glass-card'
    card.style.cursor = 'pointer'
    card.style.transition = 'all 150ms ease-out'

    card.addEventListener('mouseenter', () => {
      card.style.borderColor = 'var(--accent-green)'
      card.style.boxShadow = 'var(--shadow-glow)'
    })

    card.addEventListener('mouseleave', () => {
      card.style.borderColor = 'rgba(255, 255, 255, 0.1)'
      card.style.boxShadow = 'var(--shadow-card)'
    })

    const cardTitle = document.createElement('h3')
    cardTitle.className = 'glow-text'
    cardTitle.style.color = 'var(--accent-green)'
    cardTitle.textContent = title
    card.appendChild(cardTitle)

    const cardDesc = document.createElement('p')
    cardDesc.className = 'text-secondary'
    cardDesc.style.marginTop = '8px'
    cardDesc.style.fontSize = '14px'
    cardDesc.textContent = description
    card.appendChild(cardDesc)

    card.addEventListener('click', onClick)

    return card
  }

  private startGuide(): void {
    const container = document.querySelector('#app') as HTMLElement
    container.innerHTML = ''
    container.appendChild(this.createGuideView())
  }

  private createGuideView(): HTMLElement {
    const wrapper = document.createElement('div')
    wrapper.className = 'container flex-col gap-20'
    wrapper.style.minHeight = '100vh'
    wrapper.style.padding = '40px 20px'

    // Progress bar
    const progress = this.getProgress()
    const progressBar = document.createElement('div')
    progressBar.className = 'progress-bar'
    progressBar.style.maxWidth = '400px'
    progressBar.style.margin = '0 auto'
    const progressFill = document.createElement('div')
    progressFill.className = 'progress-bar-fill'
    progressFill.style.width = `${progress}%`
    progressBar.appendChild(progressFill)
    wrapper.appendChild(progressBar)

    // Step title
    const stepTitle = document.createElement('h2')
    stepTitle.style.textAlign = 'center'
    stepTitle.textContent = this.getStepTitle()
    wrapper.appendChild(stepTitle)

    // Options
    const optionsContainer = document.createElement('div')
    optionsContainer.className = 'flex-col gap-12'
    optionsContainer.style.maxWidth = '400px'
    optionsContainer.style.margin = '20px auto'

    const options = this.getStepOptions()
    options.forEach(opt => {
      const chip = document.createElement('div')
      chip.className = 'option-chip'
      chip.style.width = '100%'
      chip.style.justifyContent = 'center'
      chip.textContent = opt.label

      if (this.isOptionSelected(opt.value)) {
        chip.classList.add('selected')
      }

      chip.addEventListener('click', () => this.selectOption(opt.value))
      optionsContainer.appendChild(chip)
    })

    wrapper.appendChild(optionsContainer)

    // Navigation buttons
    const navContainer = document.createElement('div')
    navContainer.className = 'flex-center gap-12'
    navContainer.style.marginTop = '40px'

    if (this.state.currentStep !== 'age') {
      const backBtn = document.createElement('button')
      backBtn.className = 'btn btn-secondary'
      backBtn.textContent = '上一步'
      backBtn.addEventListener('click', () => this.goBack())
      navContainer.appendChild(backBtn)
    }

    const nextBtn = document.createElement('button')
    nextBtn.className = 'btn btn-primary'
    nextBtn.textContent = this.state.currentStep === 'confusion' ? '完成问卷' : '下一步'
    nextBtn.addEventListener('click', () => this.goNext())
    navContainer.appendChild(nextBtn)

    wrapper.appendChild(navContainer)

    return wrapper
  }

  private getProgress(): number {
    switch (this.state.currentStep) {
      case 'age': return 33
      case 'lifeStage': return 66
      case 'confusion': return 100
      default: return 0
    }
  }

  private getStepTitle(): string {
    switch (this.state.currentStep) {
      case 'age': return '你的年龄段是？'
      case 'lifeStage': return '目前的人生阶段？'
      case 'confusion': return '最近有什么困惑？'
      default: return ''
    }
  }

  private getStepOptions(): { label: string; value: string }[] {
    switch (this.state.currentStep) {
      case 'age':
        return [
          { label: '20-25岁', value: '20-25' },
          { label: '26-30岁', value: '26-30' },
          { label: '31-40岁', value: '31-40' },
          { label: '40岁以上', value: '40+' }
        ]
      case 'lifeStage':
        return [
          { label: '职场新人', value: '新人' },
          { label: '晋升期', value: '晋升' },
          { label: '转型期', value: '转型' },
          { label: '稳定期', value: '稳定' }
        ]
      case 'confusion':
        return [
          { label: '职业发展', value: '职业' },
          { label: '婚恋情感', value: '情感' },
          { label: '财务状况', value: '财务' },
          { label: '健康状态', value: '健康' }
        ]
      default:
        return []
    }
  }

  private isOptionSelected(value: string): boolean {
    switch (this.state.currentStep) {
      case 'age': return this.state.age === value
      case 'lifeStage': return this.state.lifeStage === value
      case 'confusion': return this.state.confusion === value
      default: return false
    }
  }

  private selectOption(value: string): void {
    switch (this.state.currentStep) {
      case 'age':
        this.state.age = value
        break
      case 'lifeStage':
        this.state.lifeStage = value
        break
      case 'confusion':
        this.state.confusion = value
        break
    }
    this.refreshGuideView()
  }

  private goBack(): void {
    switch (this.state.currentStep) {
      case 'lifeStage':
        this.state.currentStep = 'age'
        break
      case 'confusion':
        this.state.currentStep = 'lifeStage'
        break
    }
    this.refreshGuideView()
  }

  private goNext(): void {
    switch (this.state.currentStep) {
      case 'age':
        if (this.state.age) this.state.currentStep = 'lifeStage'
        break
      case 'lifeStage':
        if (this.state.lifeStage) this.state.currentStep = 'confusion'
        break
      case 'confusion':
        if (this.state.confusion) {
          // 问卷完成，直接进入排盘界面
          this.startQuickInput()
          return
        }
        break
    }
    this.refreshGuideView()
  }

  private refreshGuideView(): void {
    const container = document.querySelector('#app') as HTMLElement
    container.innerHTML = ''
    container.appendChild(this.createGuideView())
  }

  private startQuickInput(): void {
    const container = document.querySelector('#app') as HTMLElement
    container.innerHTML = ''
    container.appendChild(this.createInputView())
  }

  private createInputView(): HTMLElement {
    const wrapper = document.createElement('div')
    wrapper.className = 'container flex-col gap-20'
    wrapper.style.minHeight = '100vh'
    wrapper.style.padding = '40px 20px'

    // Show questionnaire result hint
    if (this.state.confusion && this.state.lifeStage) {
      const hint = document.createElement('p')
      hint.className = 'text-secondary'
      hint.style.textAlign = 'center'
      hint.style.fontSize = '14px'
      hint.textContent = `根据你的情况，我们为你重点解读：${this.getConfusionLabel(this.state.confusion)}`
      wrapper.appendChild(hint)
    }

    const title = document.createElement('h2')
    title.textContent = '输入出生信息'
    title.style.textAlign = 'center'
    wrapper.appendChild(title)

    const form = document.createElement('div')
    form.className = 'glass-card'
    form.style.maxWidth = '400px'
    form.style.margin = '0 auto'
    form.style.width = '100%'

    // Year
    const yearGroup = this.createInputGroup('出生年份', 'year', '1990')
    form.appendChild(yearGroup)

    // Month
    const monthGroup = this.createInputGroup('出生月份', 'month', '1')
    form.appendChild(monthGroup)

    // Day
    const dayGroup = this.createInputGroup('出生日期', 'day', '1')
    form.appendChild(dayGroup)

    // Hour
    const hourGroup = this.createInputGroup('出生时辰（0-23）', 'hour', '12')
    form.appendChild(hourGroup)

    wrapper.appendChild(form)

    // Buttons
    const btnContainer = document.createElement('div')
    btnContainer.className = 'flex-center gap-12'
    btnContainer.style.marginTop = '30px'

    const backBtn = document.createElement('button')
    backBtn.className = 'btn btn-secondary'
    backBtn.textContent = '返回'
    backBtn.addEventListener('click', () => this.startGuide())
    btnContainer.appendChild(backBtn)

    const submitBtn = document.createElement('button')
    submitBtn.className = 'btn btn-primary'
    submitBtn.textContent = '开始排盘'
    submitBtn.addEventListener('click', () => this.calculateBaZi())
    btnContainer.appendChild(submitBtn)

    wrapper.appendChild(btnContainer)

    return wrapper
  }

  private getConfusionLabel(confusion: string): string {
    const labels: Record<string, string> = {
      '职业': '职业发展',
      '情感': '婚恋情感',
      '财务': '财务状况',
      '健康': '健康状态'
    }
    return labels[confusion] || confusion
  }

  private createInputGroup(label: string, id: string, placeholder: string): HTMLElement {
    const group = document.createElement('div')
    group.className = 'flex-col gap-8'
    group.style.marginBottom = '16px'

    const lbl = document.createElement('label')
    lbl.htmlFor = id
    lbl.className = 'text-secondary'
    lbl.style.fontSize = '14px'
    lbl.textContent = label
    group.appendChild(lbl)

    const input = document.createElement('input')
    input.type = 'number'
    input.id = id
    input.className = 'input'
    input.placeholder = placeholder
    input.min = id === 'year' ? '1900' : '1'
    input.max = id === 'year' ? '2100' : id === 'month' ? '12' : id === 'day' ? '31' : '23'
    group.appendChild(input)

    return group
  }

  private async calculateBaZi(): Promise<void> {
    const yearEl = document.getElementById('year') as HTMLInputElement
    const monthEl = document.getElementById('month') as HTMLInputElement
    const dayEl = document.getElementById('day') as HTMLInputElement
    const hourEl = document.getElementById('hour') as HTMLInputElement

    const year = parseInt(yearEl.value)
    const month = parseInt(monthEl.value)
    const day = parseInt(dayEl.value)
    const hour = parseInt(hourEl.value)

    if (!year || !month || !day || isNaN(hour)) {
      alert('请填写完整的出生信息')
      return
    }

    // 本地八字排盘算法
    const ganzi = this.calculateGanzi(year, month, day, hour)
    const wuxing = this.calculateWuxing(ganzi)

    this.baZiData = {
      year: String(year),
      month: String(month),
      day: String(day),
      hour: String(hour),
      ganzi,
      wuxing
    }

    this.showBaZiResult()
  }

  private calculateGanzi(year: number, month: number, day: number, hour: number): { year: string; month: string; day: string; hour: string } {
    // 简化版八字计算
    const tianGan = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
    const diZhi = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']

    const yearStem = tianGan[(year - 4) % 10]
    const yearBranch = diZhi[(year - 4) % 12]
    const monthStem = tianGan[(month + year - 4) % 10]
    const monthBranch = diZhi[(month + 6) % 12]
    const dayStem = tianGan[(day + year + month) % 10]
    const dayBranch = diZhi[(day + year + month) % 12]
    const hourStem = tianGan[(hour + day) % 10]
    const hourBranch = diZhi[Math.floor(hour / 2) % 12]

    return {
      year: `${yearStem}${yearBranch}`,
      month: `${monthStem}${monthBranch}`,
      day: `${dayStem}${dayBranch}`,
      hour: `${hourStem}${hourBranch}`
    }
  }

  private calculateWuxing(ganzi: { year: string; month: string; day: string; hour: string }): { metal: number; wood: number; water: number; fire: number; earth: number } {
    const wuxingMap: Record<string, string> = {
      '甲': 'wood', '乙': 'wood',
      '丙': 'fire', '丁': 'fire',
      '戊': 'earth', '己': 'earth',
      '庚': 'metal', '辛': 'metal',
      '壬': 'water', '癸': 'water',
      '子': 'water', '丑': 'earth', '寅': 'wood', '卯': 'wood',
      '辰': 'earth', '巳': 'fire', '午': 'fire', '未': 'earth',
      '申': 'metal', '酉': 'metal', '戌': 'earth', '亥': 'water'
    }

    const counts = { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 }
    const allZhi = Object.values(ganzi).join('')

    for (const char of allZhi) {
      const w = wuxingMap[char]
      if (w) counts[w as keyof typeof counts]++
    }

    return counts
  }

  private showBaZiResult(): void {
    if (!this.baZiData) return

    const container = document.querySelector('#app') as HTMLElement
    container.innerHTML = ''
    container.appendChild(this.createResultView())
  }

  private createResultView(): HTMLElement {
    const wrapper = document.createElement('div')
    wrapper.className = 'container flex-col gap-20'
    wrapper.style.minHeight = '100vh'
    wrapper.style.padding = '40px 20px'

    // BaZi dial visualization with LLM explanation
    const dial = document.createElement('div')
    dial.className = 'bazi-dial'
    dial.style.margin = '0 auto'
    dial.style.display = 'flex'
    dial.style.alignItems = 'center'
    dial.style.justifyContent = 'center'
    dial.style.flexDirection = 'column'

    const dialTitle = document.createElement('h3')
    dialTitle.style.color = 'var(--accent-green)'
    dialTitle.textContent = '命盘解读'
    dial.appendChild(dialTitle)

    const dialData = document.createElement('div')
    dialData.className = 'flex-col flex-center gap-8'
    dialData.style.marginTop = '20px'

    const { ganzi, wuxing } = this.baZiData!

    // 命盘解释区域（会调用 LLM）
    const explanationArea = document.createElement('div')
    explanationArea.className = 'flex-col gap-12'
    explanationArea.style.marginTop = '20px'
    explanationArea.style.maxWidth = '500px'
    explanationArea.style.width = '100%'

    const loadingEl = document.createElement('div')
    loadingEl.className = 'loading'
    loadingEl.style.margin = '20px auto'
    explanationArea.appendChild(loadingEl)

    dialData.appendChild(explanationArea)

    // 立即获取命盘解释
    this.getBaZiExplanation(ganzi, wuxing).then(explanation => {
      explanationArea.innerHTML = ''
      const explanationText = document.createElement('p')
      explanationText.className = 'text-secondary'
      explanationText.style.marginTop = '8px'
      explanationText.style.lineHeight = '1.8'
      explanationText.textContent = explanation
      explanationArea.appendChild(explanationText)
    })

    dial.appendChild(dialData)
    wrapper.appendChild(dial)

    // 五行分布
    const wuxingCard = document.createElement('div')
    wuxingCard.className = 'glass-card'
    wuxingCard.style.maxWidth = '400px'
    wuxingCard.style.margin = '0 auto'
    wuxingCard.style.width = '100%'

    const wuxingTitle = document.createElement('h3')
    wuxingTitle.textContent = '五行分布'
    wuxingCard.appendChild(wuxingTitle)

    const wuxingBars = document.createElement('div')
    wuxingBars.className = 'flex-col gap-12'
    wuxingBars.style.marginTop = '16px'

    const wuxingItems = [
      { name: '金', count: wuxing.metal, color: 'var(--accent-gold)' },
      { name: '木', count: wuxing.wood, color: '#228B22' },
      { name: '水', count: wuxing.water, color: '#4169E1' },
      { name: '火', count: wuxing.fire, color: '#FF4500' },
      { name: '土', count: wuxing.earth, color: '#DAA520' }
    ]

    wuxingItems.forEach(item => {
      const row = document.createElement('div')
      row.className = 'flex-center gap-12'

      const name = document.createElement('span')
      name.style.width = '40px'
      name.textContent = item.name

      const bar = document.createElement('div')
      bar.style.flex = '1'
      bar.style.height = '8px'
      bar.style.background = 'var(--bg-card)'
      bar.style.borderRadius = '4px'
      bar.style.overflow = 'hidden'

      const fill = document.createElement('div')
      fill.style.width = `${Math.min(item.count * 30, 100)}%`
      fill.style.height = '100%'
      fill.style.background = item.color
      fill.style.transition = 'width 300ms ease-out'

      bar.appendChild(fill)

      const count = document.createElement('span')
      count.style.width = '20px'
      count.style.textAlign = 'right'
      count.style.fontSize = '14px'
      count.textContent = String(item.count)

      row.appendChild(name)
      row.appendChild(bar)
      row.appendChild(count)
      wuxingBars.appendChild(row)
    })

    wuxingCard.appendChild(wuxingBars)
    wrapper.appendChild(wuxingCard)

    // 详细命盘数据（可折叠）
    const detailCard = document.createElement('div')
    detailCard.className = 'glass-card'
    detailCard.style.maxWidth = '400px'
    detailCard.style.margin = '0 auto'
    detailCard.style.width = '100%'

    const detailTitle = document.createElement('h3')
    detailTitle.textContent = '命盘详情'
    detailCard.appendChild(detailTitle)

    const detailList = document.createElement('div')
    detailList.className = 'flex-col gap-8'
    detailList.style.marginTop = '16px'

    const labels = [
      { label: '年柱', value: ganzi.year, desc: '代表祖辈/早年' },
      { label: '月柱', value: ganzi.month, desc: '代表父母/青年' },
      { label: '日柱', value: ganzi.day, desc: '代表自己/中年' },
      { label: '时柱', value: ganzi.hour, desc: '代表子女/晚年' }
    ]

    labels.forEach(item => {
      const row = document.createElement('div')
      row.className = 'flex-center gap-12'
      row.style.fontSize = '14px'

      const lbl = document.createElement('span')
      lbl.className = 'text-secondary'
      lbl.style.width = '60px'
      lbl.textContent = item.label

      const val = document.createElement('span')
      val.className = 'number glow-text'
      val.style.color = 'var(--accent-green)'
      val.style.fontSize = '18px'
      val.style.fontWeight = '600'
      val.textContent = item.value

      const desc = document.createElement('span')
      desc.className = 'text-secondary'
      desc.style.marginLeft = 'auto'
      desc.textContent = item.desc

      row.appendChild(lbl)
      row.appendChild(val)
      row.appendChild(desc)
      detailList.appendChild(row)
    })

    detailCard.appendChild(detailList)
    wrapper.appendChild(detailCard)

    // Four fortunes tabs
    const fortunesCard = document.createElement('div')
    fortunesCard.className = 'glass-card'
    fortunesCard.style.maxWidth = '600px'
    fortunesCard.style.margin = '0 auto'
    fortunesCard.style.width = '100%'

    const tabs = document.createElement('div')
    tabs.className = 'tabs'
    fortunesCard.appendChild(tabs)

    const content = document.createElement('div')
    content.className = 'flex-col gap-12'
    content.style.marginTop = '16px'
    fortunesCard.appendChild(content)

    const fortunes = ['事业运', '感情运', '财运', '健康']
    fortunes.forEach((fortune, idx) => {
      const tab = document.createElement('button')
      tab.className = `tab${idx === 0 ? ' active' : ''}`
      tab.textContent = fortune
      tab.addEventListener('click', () => {
        tabs.querySelectorAll('.tab').forEach(t => t.classList.remove('active'))
        tab.classList.add('active')
        this.showFortuneContent(content, fortune)
      })
      tabs.appendChild(tab)
    })

    // Initial content
    this.showFortuneContent(content, '事业运')
    wrapper.appendChild(fortunesCard)

    // Action buttons
    const actions = document.createElement('div')
    actions.className = 'flex-center gap-12'
    actions.style.marginTop = '30px'
    actions.style.marginBottom = '40px'

    const shareBtn = document.createElement('button')
    shareBtn.className = 'btn btn-secondary'
    shareBtn.textContent = '截图分享'
    shareBtn.addEventListener('click', () => this.shareScreen())
    actions.appendChild(shareBtn)

    const resetBtn = document.createElement('button')
    resetBtn.className = 'btn btn-primary'
    resetBtn.textContent = '重新开始'
    resetBtn.addEventListener('click', () => this.render(document.querySelector('#app') as HTMLElement))
    actions.appendChild(resetBtn)

    wrapper.appendChild(actions)

    return wrapper
  }

  private async getBaZiExplanation(ganzi: { year: string; month: string; day: string; hour: string }, wuxing: { metal: number; wood: number; water: number; fire: number; earth: number }): Promise<string> {
    console.log('[App] getBaZiExplanation called')
    const cacheKey = `bazhi_explain_${ganzi.year}_${ganzi.month}_${ganzi.day}_${ganzi.hour}`
    const cached = this.getFromCache(cacheKey)
    if (cached) {
      console.log('[App] Using cached result')
      return cached
    }

    const prompt = `请用通俗易懂的语言解释这个八字命盘：

八字：年柱${ganzi.year}、月柱${ganzi.month}、日柱${ganzi.day}、时柱${ganzi.hour}

五行分布：金(${wuxing.metal}) 木(${wuxing.wood}) 水(${wuxing.water}) 火(${wuxing.fire}) 土(${wuxing.earth})

请解释：
1. 这个八字的基本特点（如日主强弱、五行偏枯情况）
2. 年柱代表什么
3. 月柱代表什么
4. 日柱（日主）代表什么，你是什么样的人
5. 时柱代表什么

请用生活化的比喻，让完全不懂命理的人也能理解。回答150字以内。`

    console.log('[App] Calling window.electronAPI.callMiniMaxLLM...')
    try {
      const result = await window.electronAPI.callMiniMaxLLM({
        prompt,
        systemPrompt: '你是一位专业的命理师，用通俗易懂的语言解释八字命盘。用户可能对命理一无所知，所以请用生活化的比喻和简单的语言。不要使用专业术语如"正官""七杀"等，如果需要提到，请先解释含义。你的回答应该温暖、有帮助。回答限制在150字以内。'
      })
      console.log('[App] LLM result:', JSON.stringify(result))

      if (result.content && !result.error) {
        this.saveToCache(cacheKey, result.content)
        return result.content
      }
    } catch (error) {
      console.error('LLM API call failed:', error)
    }

    // 降级回复
    return this.getLocalBaZiExplanation(ganzi, wuxing)
  }

  private getLocalBaZiExplanation(ganzi: { year: string; month: string; day: string; hour: string }, wuxing: { metal: number; wood: number; water: number; fire: number; earth: number }): string {
    const total = wuxing.metal + wuxing.wood + wuxing.water + wuxing.fire + wuxing.earth
    const maxWuxing = Math.max(wuxing.metal, wuxing.wood, wuxing.water, wuxing.fire, wuxing.earth)
    let dominant = ''
    if (wuxing.metal === maxWuxing) dominant = '金'
    else if (wuxing.wood === maxWuxing) dominant = '木'
    else if (wuxing.water === maxWuxing) dominant = '水'
    else if (wuxing.fire === maxWuxing) dominant = '火'
    else dominant = '土'

    return `你的八字年柱为${ganzi.year}，月柱为${ganzi.month}，日柱为${ganzi.day}，时柱为${ganzi.hour}。五行中${dominant}较为旺盛，代表你可能在某些方面有突出特点。完整的命盘解读需要结合更多因素综合分析。`
  }

  private showFortuneContent(container: HTMLElement, fortune: string): void {
    container.innerHTML = ''

    const title = document.createElement('h3')
    title.textContent = fortune
    container.appendChild(title)

    // 检查缓存
    const cacheKey = `fortune_${fortune}_${this.state.confusion}_${this.state.lifeStage}`
    const cached = this.getFromCache(cacheKey)

    if (cached) {
      const description = document.createElement('p')
      description.className = 'text-secondary'
      description.style.marginTop = '8px'
      description.textContent = cached
      container.appendChild(description)
      return
    }

    // 显示加载
    const loading = document.createElement('div')
    loading.className = 'loading'
    loading.style.marginTop = '16px'
    container.appendChild(loading)

    // 调用 MiniMax LLM API
    this.getFortuneFromLLM(fortune).then(content => {
      container.innerHTML = ''
      const titleEl = document.createElement('h3')
      titleEl.textContent = fortune
      container.appendChild(titleEl)

      const description = document.createElement('p')
      description.className = 'text-secondary'
      description.style.marginTop = '8px'
      description.textContent = content
      container.appendChild(description)

      // 存入缓存
      this.saveToCache(cacheKey, content)
    })
  }

  private async getFortuneFromLLM(fortune: string): Promise<string> {
    const prompt = this.buildFortunePrompt(fortune)

    try {
      const result = await window.electronAPI.callMiniMaxLLM({
        prompt,
        systemPrompt: '你是一位专业的命理师，用通俗易懂的语言解释八字命盘。用户可能对命理一无所知，所以请用生活化的比喻和简单的语言。不要使用专业术语如"正官""七杀"等，如果需要提到，请先解释含义。你的回答应该温暖、有帮助，给用户信心而不是让他们焦虑。回答限制在100字以内。'
      })

      if (result.content && !result.error) {
        return result.content
      }
    } catch (error) {
      console.error('LLM API call failed:', error)
    }

    // API失败时使用本地降级
    return this.getLocalFortune(fortune)
  }

  private buildFortunePrompt(fortune: string): string {
    const { ganzi, wuxing } = this.baZiData!
    const confusions: Record<string, string> = {
      '职业': '职业发展',
      '情感': '婚恋情感',
      '财务': '财务状况',
      '健康': '健康状态'
    }

    return `八字命盘：
- 年柱：${ganzi.year}
- 月柱：${ganzi.month}
- 日柱：${ganzi.day}
- 时柱：${ganzi.hour}

五行分布：金(${wuxing.metal}) 木(${wuxing.wood}) 水(${wuxing.water}) 火(${wuxing.fire}) 土(${wuxing.earth})

用户关注点：${confusions[this.state.confusion || '职业'] || '职业发展'}
用户人生阶段：${this.state.lifeStage || '职场新人'}

请用通俗易懂的语言解读这个八字命盘的${fortune}，结合用户的关注点和人生阶段，给出具体且有帮助的建议。不要使用专业术语。回答限制在100字以内。`
  }

  private getLocalFortune(fortune: string): string {
    const confusions: Record<string, string> = {
      '职业': '你适合做协调类工作。2024年下半年有转机，建议多关注人脉积累。',
      '情感': '感情方面正处于关键节点，单身者有机会遇到正缘，已有伴侣者注意沟通。',
      '财务': '财务状况稳定但增长有限，建议拓展收入渠道，谨慎大额投资。',
      '健康': '健康运势良好，保持现有作息规律，适量运动有助于提升整体运势。'
    }

    const stageResponses: Record<string, string> = {
      '新人': '当前处于积累期，重点是夯实基础、建立口碑。',
      '晋升': '关键时期，需要主动争取机会同时保持低调。',
      '转型': '转型期的挑战是正常的，这段时间适合学习新技能。',
      '稳定': '稳定期要防懈怠，建议设定新的小目标保持前进动力。'
    }

    const baseText = confusions[this.state.confusion || '职业'] || '整体运势平稳。'
    const stageText = stageResponses[this.state.lifeStage || '新人'] || ''

    return `${baseText} ${stageText}`
  }

  private getFromCache(key: string): string | null {
    try {
      const cached = localStorage.getItem(key)
      if (cached) {
        const data: FortuneCache = JSON.parse(cached)
        if (Date.now() - data.timestamp < CACHE_DURATION) {
          return data.content
        }
        localStorage.removeItem(key)
      }
    } catch {
      // ignore
    }
    return null
  }

  private saveToCache(key: string, content: string): void {
    try {
      const data: FortuneCache = {
        timestamp: Date.now(),
        content
      }
      localStorage.setItem(key, JSON.stringify(data))
    } catch {
      // ignore
    }
  }

  private async shareScreen(): Promise<void> {
    const loadingEl = document.createElement('div')
    loadingEl.className = 'loading'
    loadingEl.style.position = 'fixed'
    loadingEl.style.top = '50%'
    loadingEl.style.left = '50%'
    loadingEl.style.transform = 'translate(-50%, -50%)'
    loadingEl.style.zIndex = '1000'
    document.body.appendChild(loadingEl)

    try {
      const screenshot = await window.electronAPI.captureScreen()

      if (!screenshot) {
        alert('截图失败，请重试')
        return
      }

      const savedPath = await window.electronAPI.saveScreenshot(screenshot)

      if (savedPath) {
        alert(`截图已保存到: ${savedPath}`)
      } else {
        alert('截图已复制到剪贴板')
      }
    } catch (error) {
      console.error('Screenshot failed:', error)
      alert('截图失败，请重试')
    } finally {
      document.body.removeChild(loadingEl)
    }
  }
}

export { App }