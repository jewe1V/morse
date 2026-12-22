import {bootstrapApplication} from '@angular/platform-browser';
import {provideBrowserGlobalErrorListeners} from '@angular/core';
import {AppComponent} from './app/app';
bootstrapApplication(AppComponent,{providers:[provideBrowserGlobalErrorListeners()]}).catch(console.error);
