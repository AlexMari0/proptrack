import type { FunctionalComponent, VNodeChild } from 'vue'

/** Renders content a spec built with a render function, such as a custom column or section. */
export const RenderContent: FunctionalComponent<{ content: VNodeChild }> = (props) => props.content
