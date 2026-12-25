import { launch } from './main'
import { terrain } from './terrain'

launch(Promise.all([terrain()]))
