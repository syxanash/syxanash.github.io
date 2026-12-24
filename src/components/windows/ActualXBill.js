import React, { Component } from 'react';

import './ActualXBill.css';

import xbillIcon from '../../resources/images/bill/bill_stopped.gif';

class ActualXBillHeader extends Component {
  render = () => (
    <React.Fragment>
      <img src={ xbillIcon } alt='icon' style={ { height: '15px' } }/> XBill
    </React.Fragment>
  )
}

class ActualXBillBody extends Component {
  frame = React.createRef();

  componentDidMount() {
    window.addEventListener('blur', this.onBlur);
  }

  componentWillUnmount() {
    window.removeEventListener('blur', this.onBlur);
    clearTimeout(this.blurTimeout);
  }

  // Clicks inside an iframe never reach the parent page, but the parent does
  // lose focus. Fake a click so Kernal's onClick brings this window to the top.
  onBlur = () => {
    clearTimeout(this.blurTimeout);
    this.blurTimeout = setTimeout(() => {
      const frame = this.frame.current;

      if (frame && document.activeElement === frame) {
        frame.click();
      }
    }, 0);
  }

  render = () => (
    <iframe
      ref={ this.frame }
      className='xbill-frame'
      title='XBill'
      src={ `${process.env.PUBLIC_URL}/xbill/index.html` }
    />
  )
}

export { ActualXBillHeader, ActualXBillBody };
