import type { ICreateApp } from '../types/apps.types'

const appendTextField = (
  formData: FormData,
  key: string,
  value: string | number | boolean | null | undefined,
) => {
  if (value === null || value === undefined) return

  formData.append(key, String(value))
}

export const getAppFormData = (app: ICreateApp) => {
  const formData = new FormData()

  appendTextField(formData, 'name', app.name)
  appendTextField(formData, 'alternateName', app.alternateName)
  appendTextField(formData, 'descriptionMarkdown', app.descriptionMarkdown)
  appendTextField(formData, 'categoryIds', app.categoryIds?.join(','))
  appendTextField(formData, 'price', app.price)

  appendTextField(formData, 's3Key', app.s3Key)
  appendTextField(formData, 'bundleIdentifier', app.bundleIdentifier)
  appendTextField(formData, 'bundleVersion', app.bundleVersion)
  appendTextField(formData, 'appVersion', app.appVersion)
  appendTextField(formData, 'minimumIosVersion', app.minimumIosVersion)

  const icon = app.icon?.[0]?.originFileObj
  if (icon) formData.append('icon', icon)

  const secondaryIcon = app.secondaryIcon?.[0]?.originFileObj
  if (secondaryIcon) formData.append('secondaryIcon', secondaryIcon)
  if (app.secondaryIcon?.length === 0) {
    formData.append('removeSecondaryIcon', 'true')
  }

  return formData
}
