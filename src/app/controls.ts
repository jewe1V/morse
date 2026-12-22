import {Component,Input,Output,EventEmitter} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {type TransmissionSettings} from './morse';
@Component({selector:'m-controls',standalone:true,imports:[FormsModule],template:`
<div class="field-grid">
 <label>Объём текста<div class="input-unit"><input type="number" min="1" max="1000" [(ngModel)]="s.count" (change)="update()"><select aria-label="Единица объёма" [(ngModel)]="s.unit" (ngModelChange)="update()"><option value="groups">групп</option><option value="chars">знаков</option></select></div></label>
 <label>Скорость<div class="input-unit"><input type="number" min="1" max="100" [(ngModel)]="s.speed" (change)="update()"><span>{{s.unit==='chars'?'зн/мин':'гр/мин'}}</span></div></label>
 <label>Между знаками<div class="input-unit"><input type="number" min="1" max="100" [(ngModel)]="s.charGap" (change)="update()"><span>{{s.pauseUnit==='dots'?'точек':'тире'}}</span></div></label>
 <label>Между группами<div class="input-unit"><input type="number" min="1" max="100" [(ngModel)]="s.wordGap" (change)="update()"><span>{{s.pauseUnit==='dots'?'точек':'тире'}}</span></div></label>
 <label>Повтор знака<div class="input-unit"><input type="number" min="1" max="20" [(ngModel)]="s.repeat" (change)="update()"><span>раз</span></div></label>
 <label>Паузы в<select [(ngModel)]="s.pauseUnit" (ngModelChange)="update()"><option value="dots">Точках</option><option value="dashes">Тире</option></select></label>
</div>
<div class="divider"></div>
<label class="switch-row">Группы по 5 знаков<input type="checkbox" [(ngModel)]="s.group" (ngModelChange)="update()"><span class="switch"></span></label>
<label class="switch-row">Без повторных знаков<input type="checkbox" [(ngModel)]="s.noRepeat" (ngModelChange)="update()"><span class="switch"></span></label>
<label class="switch-row">Короткий ноль<input type="checkbox" [(ngModel)]="s.shortZero" (ngModelChange)="update()"><span class="switch"></span></label>
@if(!training){<label class="switch-row">Скрывать текст при передаче<input type="checkbox" [(ngModel)]="s.hide" (ngModelChange)="update()"><span class="switch"></span></label><label class="switch-row">Датчик кода Морзе<input type="checkbox" [(ngModel)]="s.sensor" (ngModelChange)="update()"><span class="switch"></span></label>}
<div class="divider"></div>
<label class="switch-row">Начальная комбинация<input type="checkbox" [(ngModel)]="s.start" (ngModelChange)="update()"><span class="switch"></span></label>
@if(s.start){<input aria-label="Начальная комбинация" class="mono full" [(ngModel)]="s.startText" (ngModelChange)="update()" placeholder="=">}
<label class="switch-row">Конечная комбинация<input type="checkbox" [(ngModel)]="s.end" (ngModelChange)="update()"><span class="switch"></span></label>
@if(s.end){<input aria-label="Конечная комбинация" class="mono full" [(ngModel)]="s.endText" (ngModelChange)="update()" placeholder="К">}
`,styles:[`:host{display:block}`]})
export class ControlsComponent {
 @Input({required:true})s!:TransmissionSettings; @Input()training=false; @Output()changed=new EventEmitter<void>();
 update(){for(const [key,min,max] of [['count',1,1000],['speed',1,100],['charGap',1,100],['wordGap',1,100],['repeat',1,20]] as const)safe(this.s,key,min,max);this.changed.emit();}
}
function safe(s:TransmissionSettings,key:'count'|'speed'|'charGap'|'wordGap'|'repeat',min:number,max:number){s[key]=Math.max(min,Math.min(max,Math.round(Number(s[key])||min)));}
