'use client';
import { useDataStore } from '../context/DataStore';

export default function Toast() {
  const { toastMsg } = useDataStore();
  return (
    <div className={'wmx-toast' + (toastMsg ? ' show' : '')} role="status">
      {toastMsg}
    </div>
  );
}
