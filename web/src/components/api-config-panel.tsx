import { useRef, useState, type Ref } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ChevronRight, Copy, Download, Eye, EyeOff, FolderOpen, Pencil, Plus, Save, Settings2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { parseCustomHeaders } from '@/lib/route'
import { describeError } from '@/lib/errors'
import { Separator } from '@/components/ui/separator'
import { SwitchRow } from '@/components/switch-row'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Segmented } from '@/components/segmented'
import { EffortSuggestions, ModelPicker } from '@/components/model-picker'
import { BrandIcon } from '@/components/brand-icon'
import { useI18n } from '@/i18n'
import { plainText } from '@/plain'
import type { ApiProfile, ApiProfileManager, WebApiConfig } from '@/lib/config'
import type { ListedModel } from '@lmfpd/shared/model-list'
import { readProfileFile, saveProfileFile } from '@/lib/profile-file'
import { cn } from '@/lib/utils'
import { useMotionPreset } from '@/lib/motion'
import { TOKENIZER_MODEL } from '@lmfpd/shared/tokenizer-posterior'
import { serviceTierField } from '@lmfpd/shared/completion-request'

const placeholders: Record<WebApiConfig['format'], string> = {
  // 通用占位符避免暗示必须使用某一家服务商。
  openai: 'https://api.example.com/v1',
  responses: 'https://api.example.com/v1',
  anthropic: 'https://api.anthropic.com',
  gemini: 'https://generativelanguage.googleapis.com/v1beta',
}
const MotionButton = motion.create(Button)

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: ApiProfile
  update: (patch: Partial<WebApiConfig>) => void
  profileManager: ApiProfileManager
  disabled: boolean
  containerRef: Ref<HTMLDivElement>
}

export function ApiConfigPanel({ open, onOpenChange, config, update, profileManager, disabled, containerRef }: Props) {
  const { t, locale } = useI18n()
  const { reduced, snappy } = useMotionPreset()
  const [showKey, setShowKey] = useState(false)
  const catalogKey = `${config.id}\0${config.baseUrl}\0${config.format}\0${config.apiKey}\0${config.customHeaders}`
  const [listedModels, setListedModels] = useState<ListedModel[] | null>(null)
  const [listedFor, setListedFor] = useState(catalogKey)
  if (listedFor !== catalogKey) {
    setListedFor(catalogKey)
    setListedModels(null)
  }
  const profileNameRef = useRef<HTMLInputElement>(null)
  const profileFileRef = useRef<HTMLInputElement>(null)
  const baseUrl = config.baseUrl.trim() || t('api.baseUrlMissing')
  const model = config.model.trim() || t('api.modelMissing')
  const activeProfileName = config.name.trim() || config.model.trim() || t('api.defaultProfileName')
  const gemini = config.format === 'gemini'

  // “高级设置”默认收起；仅当当前配置偏离默认值（更换接口协议、关闭某项开关等）时才自动展开，避免把已修改的选项藏起来。
  const advancedDirty =
    config.format !== 'openai' ||
    config.effort.trim() !== '' ||
    config.serviceTier !== 'default' ||
    config.customHeaders.trim() !== '' ||
    (config.stream ?? true) === false ||
    (config.parallel ?? true) === false ||
    config.relaxed !== true ||
    config.autoVerify !== true ||
    config.tokenizerProbe ||
    config.image
  const [advancedState, setAdvancedState] = useState({ id: config.id, open: advancedDirty })
  // 切换配置预设后按该预设是否偏离默认值重新决定展开状态。
  const advancedOpen = advancedState.id === config.id ? advancedState.open : advancedDirty
  const setAdvancedOpen = (next: boolean) => setAdvancedState({ id: config.id, open: next })

  async function loadProfile(file: File | undefined) {
    if (!file) return
    try {
      const { name, config: loaded } = await readProfileFile(file)
      setShowKey(false)
      profileManager.create(name, loaded)
      onOpenChange(true)
      toast.success(t('api.profileLoaded'))
    } catch {
      toast.error(t('api.profileLoadFailed'))
    }
  }

  function saveProfile() {
    if (profileManager.save()) toast.success(t('api.profileSaved'))
  }

  const [exportConfirmOpen, setExportConfirmOpen] = useState(false)
  const [exportAfterMenu, setExportAfterMenu] = useState(false)
  const exportNoKeyRef = useRef<HTMLButtonElement>(null)

  async function exportProfile(includeApiKey: boolean) {
    try {
      const result = await saveProfileFile(config, activeProfileName, includeApiKey)
      setExportConfirmOpen(false)
      const key = result === 'saved'
        ? (includeApiKey ? 'api.profileExported' : 'api.profileExportedNoKey')
        : 'api.profileDownloadStarted'
      toast.success(t(key))
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      toast.error(t('api.profileExportFailed'))
    }
  }

  function requestExport() {
    if (!config.apiKey.trim()) {
      void exportProfile(false)
      return
    }
    // 等配置下拉菜单完全关闭（焦点归还结束）后再打开导出确认框，避免菜单把焦点抢回菜单项。
    setExportAfterMenu(true)
  }

  return (
    <Collapsible
      ref={containerRef}
      open={open}
      onOpenChange={next => { setShowKey(false); onOpenChange(next) }}
      className="fp-card rr-block scroll-mt-20"
      aria-label={t('api.title')}
    >
      <input
        ref={profileFileRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={event => {
          void loadProfile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
      <div className="flex items-center min-h-[48px] px-2 sm:px-3 py-1 gap-2">
        <DropdownMenu onOpenChangeComplete={next => { if (!next && exportAfterMenu) { setExportAfterMenu(false); setExportConfirmOpen(true) } }}>
          <DropdownMenuTrigger render={
            <MotionButton
              type="button"
              variant="outline"
              size={profileManager.isActiveDirty ? 'icon-sm' : 'sm'}
              layout="size"
              transition={snappy}
              className={cn(
                'h-8 shrink-0 overflow-hidden font-normal',
                profileManager.isActiveDirty ? 'w-8' : 'gap-1.5 px-2.5 max-w-[140px] sm:max-w-[200px]',
              )}
              disabled={disabled}
              data-rybbit-event=""
              aria-label={t(profileManager.isActiveDirty ? 'api.selectProfileDirty' : 'api.selectProfile')}
              title={profileManager.isActiveDirty ? t('api.selectProfileDirty') : undefined}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {profileManager.isActiveDirty
                  ? <motion.span key="dirty" initial={reduced ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={snappy} className="flex items-center justify-center">
                      <Settings2 className="size-4" aria-hidden="true" />
                    </motion.span>
                  : <motion.span key="named" initial={reduced ? false : { opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={snappy} className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate">{activeProfileName}</span>
                      <ChevronDown className="size-3.5 shrink-0 opacity-60" />
                    </motion.span>}
              </AnimatePresence>
            </MotionButton>
          } />
          <DropdownMenuContent align="start" className="min-w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t('api.profiles')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={profileManager.activeId}
                onValueChange={id => {
                  setShowKey(false)
                  profileManager.select(id)
                }}
              >
                {profileManager.profiles.map(p => {
                  const label = p.name.trim() || p.model.trim() || t('api.defaultProfileName')
                  return (
                    <DropdownMenuRadioItem key={p.id} value={p.id} className="cursor-pointer">
                      <span className="truncate">{label}</span>
                    </DropdownMenuRadioItem>
                  )
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => {
                  onOpenChange(true)
                  requestAnimationFrame(() => {
                    profileNameRef.current?.focus()
                    profileNameRef.current?.select()
                  })
                }}
                className="cursor-pointer"
              >
                <Pencil className="size-4" />
                <span>{t('api.renameProfile')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setShowKey(false)
                  profileManager.create()
                  onOpenChange(true)
                  toast.success(t('api.profileCreated'))
                }}
                className="cursor-pointer"
              >
                <Plus className="size-4" />
                <span>{t('api.newProfile')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => profileFileRef.current?.click()} className="cursor-pointer">
                <FolderOpen className="size-4" />
                <span>{t('api.loadProfile')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={saveProfile} className="cursor-pointer">
                <Save className="size-4" />
                <span>{t('api.saveProfile')}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={requestExport} className="cursor-pointer">
                <Download className="size-4" />
                <span>{t('api.exportProfile')}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Analytics records the text of clicked buttons; an empty `data-rybbit-event` keeps user content out of it. */}
        <CollapsibleTrigger
          data-rybbit-event=""
          className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 py-1.5 px-2 fp-mono text-sm rounded-md hover:bg-muted transition-colors cursor-pointer text-left"
          aria-label={`${t(open ? 'api.collapse' : 'api.expand')}: ${baseUrl}, ${model}`}
        >
          <span className="min-w-0 flex-1 truncate text-left" title={baseUrl}>{baseUrl}</span>
          <span className="shrink-0 text-muted-foreground" aria-hidden="true">/</span>
          <span className="min-w-0 flex-1 truncate text-left" title={model}>{model}</span>
          <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
        </CollapsibleTrigger>
      </div>

      <CollapsibleContent className="fp-api-content">
        <Separator />
        <FieldSet disabled={disabled} className="min-w-0 p-4 space-y-5" aria-label={t('api.title')}>
          <p className="text-sm text-muted-foreground">{t('api.essentialsHint')}</p>

          {/* 必填三项：接口地址、API Key、模型。其余设置收进下方“高级设置”。 */}
          <FieldGroup className="grid gap-4 md:grid-cols-2">
            <Field className="md:col-span-2">
              <FieldLabel htmlFor="api-base-url">{t('api.baseUrl')}</FieldLabel>
              <Input id="api-base-url" data-api-required className="fp-mono h-9" value={config.baseUrl} placeholder={placeholders[config.format]} autoComplete="off" spellCheck={false} onChange={e => update({ baseUrl: e.target.value })} onBlur={() => update({ baseUrl: config.baseUrl.trim() })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="api-key">{t('api.apiKey')}</FieldLabel>
              <div className="flex gap-2">
                <Input id="api-key" data-api-required className="fp-mono h-9" type={showKey ? 'text' : 'password'} value={config.apiKey} autoComplete="off" spellCheck={false} onChange={e => update({ apiKey: e.target.value })} aria-describedby="api-key-help" />
                <Tooltip>
                  <TooltipTrigger render={<Button type="button" variant="outline" size="icon-lg" disabled={disabled} aria-label={t(showKey ? 'api.hideKey' : 'api.showKey')} aria-pressed={showKey} onClick={() => setShowKey(s => !s)} />}>
                    {showKey ? <EyeOff /> : <Eye />}
                  </TooltipTrigger>
                  <TooltipContent>{t(showKey ? 'api.hideKey' : 'api.showKey')}</TooltipContent>
                </Tooltip>
              </div>
              <FieldDescription id="api-key-help">{t('api.apiKeyHelp')}</FieldDescription>
            </Field>
            <ModelPicker config={config} update={update} disabled={disabled} models={listedModels} onModelsChange={setListedModels} />
          </FieldGroup>

          <div className="rounded-xl border border-border/70">
            <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
              <CollapsibleTrigger className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium cursor-pointer transition-colors hover:bg-muted/60">
                <ChevronRight aria-hidden="true" className={cn('size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none', advancedOpen && 'rotate-90')} />
                <span>{t('api.advanced')}</span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="space-y-4 border-t border-border/70 p-4">
                  <FieldGroup className="grid gap-4 md:grid-cols-2">
                    <Field>
                      <FieldLabel>{t('api.format')}</FieldLabel>
                      <Segmented label={t('api.format')} value={config.format} disabled={disabled} onChange={format => update({
                        format, serviceTier: format === 'gemini' && config.serviceTier === 'ultrafast' ? 'default' : config.serviceTier,
                      })} options={[
                        { value: 'openai', label: t('api.formatChat'), icon: <BrandIcon family="gpt" /> },
                        { value: 'responses', label: t('api.formatResponses'), icon: <BrandIcon family="gpt" /> },
                        { value: 'anthropic', label: t('api.formatMessages'), icon: <BrandIcon family="claude" /> },
                        { value: 'gemini', label: 'Gemini API', icon: <BrandIcon family="gemini" /> },
                      ]} />
                      <FieldDescription>{plainText(locale).protocolHint}</FieldDescription>
                    </Field>
                    <EffortSuggestions model={config.model} format={config.format} models={listedModels} effort={config.effort} disabled={disabled} onChange={effort => update({ effort })} />
                    <Field>
                      <FieldLabel>{t('api.serviceTier')}</FieldLabel>
                      <Segmented label={t('api.serviceTier')} value={config.serviceTier} disabled={disabled} onChange={serviceTier => update({ serviceTier })} options={[
                        { value: 'flex', label: 'Flex' },
                        { value: 'default', label: t('api.serviceTierDefault') },
                        { value: 'fast', label: gemini ? 'Priority' : 'Fast' },
                        ...(gemini ? [] : [{ value: 'ultrafast' as const, label: 'Ultrafast' }]),
                      ]} />
                      <FieldDescription>
                        {config.serviceTier === 'default' ? t('api.serviceTierDefaultHelp')
                          : t(config.format === 'anthropic' ? 'api.serviceTierSpeedHelp' : 'api.serviceTierHelp', { field: serviceTierField(config.format), tier: gemini && config.serviceTier === 'fast' ? 'priority' : config.serviceTier })}
                      </FieldDescription>
                    </Field>
                    <CustomHeaders key={config.id} value={config.customHeaders} onChange={customHeaders => update({ customHeaders })} />
                  </FieldGroup>
                  <Separator />
                  <FieldGroup className="grid gap-4 md:grid-cols-2">
                    <SwitchRow id="api-stream" label={t('api.stream')} help={t('api.streamHelp')} checked={config.stream ?? true} onChange={stream => update({ stream })} disabled={disabled} />
                    <SwitchRow id="api-parallel" label={t('api.parallel')} help={t(config.tokenizerProbe ? 'api.parallelProbeHelp' : 'api.parallelHelp')} checked={config.parallel ?? true} onChange={parallel => update({ parallel })} disabled={disabled} />
                    <SwitchRow id="api-relaxed" label={t('api.relaxed')} help={t('api.relaxedHelp')} checked={config.relaxed} onChange={relaxed => update({ relaxed })} disabled={disabled} />
                    <SwitchRow id="api-auto" label={t('api.autoVerify')} checked={config.autoVerify} onChange={autoVerify => update({ autoVerify })} disabled={disabled} />
                    <SwitchRow id="api-tokenizer" label={t('api.tokenizerProbe')} help={t('api.tokenizerProbeHelp', { max: TOKENIZER_MODEL.maximumProbes + 2 })} checked={config.tokenizerProbe} onChange={tokenizerProbe => update({ tokenizerProbe })} disabled={disabled} />
                    <SwitchRow id="api-image" label={t('api.image')} help={t('api.imageHelp')} checked={config.image} onChange={image => update({ image })} disabled={disabled} />
                  </FieldGroup>
                  <Separator />
                  {/* 配置预设管理：保存多条 API 配置时可在这里重命名、新建、复制、保存或删除。 */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-1 min-w-[220px] flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <FieldLabel htmlFor="api-profile-name" className="shrink-0 text-meta text-muted-foreground">
                          {t('api.profileName')}
                        </FieldLabel>
                        <Input
                          ref={profileNameRef}
                          id="api-profile-name"
                          className="h-8 max-w-xs text-sm"
                          value={config.name}
                          placeholder={config.model.trim() || t('api.profileNamePlaceholder')}
                          disabled={disabled}
                          autoComplete="off"
                          spellCheck={false}
                          onChange={e => profileManager.rename(e.target.value)}
                          onBlur={() => profileManager.rename(config.name.trim())}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{t('api.profileStorageHelp')}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Tooltip>
                        <TooltipTrigger render={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1"
                            disabled={disabled}
                            onClick={() => {
                              setShowKey(false)
                              profileManager.create()
                              toast.success(t('api.profileCreated'))
                            }}
                          >
                            <Plus className="size-3.5" />
                            <span>{t('api.newProfile')}</span>
                          </Button>
                        } />
                        <TooltipContent>{t('api.newProfileHelp')}</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger render={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1"
                            disabled={disabled}
                            onClick={() => {
                              setShowKey(false)
                              profileManager.duplicate(t('api.duplicateSuffix'))
                              toast.success(t('api.profileDuplicated'))
                            }}
                          >
                            <Copy className="size-3.5" />
                            <span className="hidden sm:inline">{t('api.duplicateProfile')}</span>
                          </Button>
                        } />
                        <TooltipContent>{t('api.duplicateProfileHelp')}</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger render={
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1"
                            disabled={disabled}
                            onClick={saveProfile}
                          >
                            <Save className="size-3.5" />
                            <span>{t('api.saveProfile')}</span>
                          </Button>
                        } />
                        <TooltipContent>{t('api.saveProfileHelp')}</TooltipContent>
                      </Tooltip>

                      <Tooltip>
                        <TooltipTrigger render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            disabled={disabled || profileManager.profiles.length <= 1}
                            onClick={() => {
                              setShowKey(false)
                              if (profileManager.remove()) toast.success(t('api.profileDeleted'))
                            }}
                            aria-label={t('api.deleteProfile')}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        } />
                        <TooltipContent>{t('api.deleteProfileHelp')}</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        </FieldSet>
      </CollapsibleContent>
      <Dialog open={exportConfirmOpen} onOpenChange={setExportConfirmOpen}>
        <DialogContent initialFocus={exportNoKeyRef} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('api.exportKeyTitle')}</DialogTitle>
            <DialogDescription>{t('api.exportKeyHelp')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setExportConfirmOpen(false)}>{t('api.exportKeyCancel')}</Button>
            <Button type="button" variant="outline" onClick={() => { void exportProfile(true) }}>{t('api.exportKeyInclude')}</Button>
            <Button ref={exportNoKeyRef} type="button" onClick={() => { void exportProfile(false) }}>{t('api.exportKeyExclude')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Collapsible>
  )
}

function CustomHeaders({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const i18n = useI18n()
  const { t } = i18n
  const [open, setOpen] = useState(false)
  const count = value.split('\n').filter(line => line.trim()).length
  let error: string | undefined
  try { parseCustomHeaders(value) } catch (cause) { error = describeError(i18n, cause) }
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="min-w-0 md:col-span-2">
      <CollapsibleTrigger render={<Button variant="ghost" type="button" size="sm" className="-ml-2 gap-2" />}>
        <ChevronDown aria-hidden="true" className={cn('size-4 transition-transform motion-reduce:transition-none', !open && '-rotate-90')} />
        {t('api.customHeaders')}
        {count > 0 && <span className={cn('fp-mono text-muted-foreground', error && 'text-destructive')}>{count}</span>}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <Field className="pt-2" data-invalid={!!error || undefined}>
          <Textarea
            id="api-custom-headers"
            className="fp-mono rr-mask min-h-20 max-h-64"
            aria-label={t('api.customHeaders')}
            aria-describedby={error ? 'api-headers-error api-headers-help' : 'api-headers-help'}
            aria-invalid={!!error}
            value={value}
            placeholder={'User-Agent: my-client/1.0\nX-Client-Version: 2.3.1'}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="none"
            onChange={event => onChange(event.target.value)}
          />
          {error && <FieldError id="api-headers-error">{error}</FieldError>}
          <FieldDescription id="api-headers-help">{t('api.customHeadersHelp')}</FieldDescription>
        </Field>
      </CollapsibleContent>
    </Collapsible>
  )
}
