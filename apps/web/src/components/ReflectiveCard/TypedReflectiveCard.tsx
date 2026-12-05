import type { ComponentType } from 'react';
// @ts-ignore - React Bits ships this component as plain JSX.
import Component from './ReflectiveCard.jsx';

const TypedComponent = Component as ComponentType<any>;
export default TypedComponent;
