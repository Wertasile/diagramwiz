'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

const CAPTION_CLASS = 'text-xs text-gray-500 dark:text-gray-400'

type FiFieldProps = {
  caption?: React.ReactNode
  fieldLabel?: React.ReactNode
  labelEnd?: boolean
  className?: string
  captionClassName?: string
  wrapperClassName?: string
  title?: string
  style?: React.CSSProperties
  as?: 'label' | 'div'
  children: React.ReactNode
}

function FiField({
  caption,
  fieldLabel,
  labelEnd = false,
  className,
  captionClassName,
  wrapperClassName,
  title,
  style,
  as = 'label',
  children,
}: FiFieldProps) {
  const Comp = as
  const labelEl =
    fieldLabel != null && fieldLabel !== false ? (
      <span className="fiFieldLabel">{fieldLabel}</span>
    ) : null

  const field = (
    <Comp className={cn('fiField', className)} title={title} style={style}>
      {!labelEnd ? labelEl : null}
      {children}
      {labelEnd ? labelEl : null}
    </Comp>
  )

  if (caption == null || caption === false) return field

  return (
    <div className={cn('flex flex-col gap-1', wrapperClassName)}>
      <p className={cn(CAPTION_CLASS, captionClassName)}>{caption}</p>
      {field}
    </div>
  )
}

type FiInputProps = Omit<FiFieldProps, 'children' | 'as'> &
  Omit<React.ComponentProps<'input'>, 'title' | 'style' | 'className'> & {
    inputClassName?: string
  }

function FiInput({
  caption,
  fieldLabel,
  labelEnd,
  className,
  captionClassName,
  wrapperClassName,
  title,
  style,
  inputClassName,
  ...inputProps
}: FiInputProps) {
  return (
    <FiField
      caption={caption}
      fieldLabel={fieldLabel}
      labelEnd={labelEnd}
      className={className}
      captionClassName={captionClassName}
      wrapperClassName={wrapperClassName}
      title={title}
      style={style}
    >
      <input className={inputClassName} {...inputProps} />
    </FiField>
  )
}

type FiSelectProps = Omit<FiFieldProps, 'children' | 'as'> &
  Omit<React.ComponentProps<'select'>, 'title' | 'style' | 'className'> & {
    selectClassName?: string
    children: React.ReactNode
  }

function FiSelect({
  caption,
  fieldLabel,
  labelEnd,
  className,
  captionClassName,
  wrapperClassName,
  title,
  style,
  selectClassName = 'fiSelect',
  children,
  ...selectProps
}: FiSelectProps) {
  return (
    <FiField
      caption={caption}
      fieldLabel={fieldLabel}
      labelEnd={labelEnd}
      className={className}
      captionClassName={captionClassName}
      wrapperClassName={wrapperClassName}
      title={title}
      style={style}
    >
      <select className={selectClassName} {...selectProps}>
        {children}
      </select>
    </FiField>
  )
}

function FiFieldBlock({
  caption,
  className,
  captionClassName,
  children,
}: {
  caption?: React.ReactNode
  className?: string
  captionClassName?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {caption != null ? <p className={cn(CAPTION_CLASS, captionClassName)}>{caption}</p> : null}
      {children}
    </div>
  )
}

function FiRow({
  className,
  style,
  children,
}: React.ComponentProps<'div'>) {
  return (
    <div className={cn('fiRow', className)} style={style}>
      {children}
    </div>
  )
}

export { FiField, FiInput, FiSelect, FiFieldBlock, FiRow }
export type { FiFieldProps, FiInputProps, FiSelectProps }
