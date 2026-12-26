import React, { Component, createRef } from 'react';
import _ from 'lodash';

import {
  Cutout, Toolbar, Button, Fieldset, Checkbox, Tooltip, TextField,
} from 'react95';

import Util from '../Util';

import './WebDesktops.css';
import remoteDesktops from '../../resources/remote-desktops.json';

import mainWindowIcon from '../../resources/icons/webdesktops.gif';
import hyperlinkIcon from '../../resources/icons/hyperlink.gif';
import infoIcon from '../../resources/icons/info.png';
import gearIcon from '../../resources/icons/gear.gif';
import categoriesIcon from '../../resources/icons/categories.png';
import starIcon from '../../resources/images/yellow-star.gif';
import searchIcon from '../../resources/icons/search.png';
import searchAnimatedIcon from '../../resources/icons/search_animation.gif';

import modemIcon from '../../resources/icons/modem.gif';
import laptopIcon from '../../resources/icons/laptop.gif';
import desktopsDirectoryIcon from '../../resources/icons/desktops-directory.gif';
import connectionIcon from '../../resources/icons/connection.gif';

import blackCursor from '../../resources/icons/pointers/cursor.gif';

const webDesktopsIcons = require.context('../../resources/icons/webdesktops', true);

const FALLBACK_ICONS = {
  'win3.gif': 'windows-retro.png',
  'windows.gif': 'windows-9x.png',
  'windows_new.png': 'windows-xp.png',
  'windows11.gif': 'win11.png',
  'mac.gif': 'finder.png',
  'mac_new.gif': 'apple.png',
  'linux.gif': 'linux.png',
  'unix.gif': 'unix1.png',
  'amiga.gif': 'amiga.png',
  'atari.gif': 'atari.png',
  'next.gif': 'NeXT_logo.png',
  'IBM.gif': 'Os2logo.png',
  'obscure.gif': 'obscure.gif',
};

class WebDesktopsHeader extends Component {
  render = () => (
    <React.Fragment>
      <img src={ mainWindowIcon } alt='remote desktops icon' style={ { height: '15px' } }/> Web Desktops Gallery
    </React.Fragment>
  )
}

const SORT_OPTIONS = { NEWEST: 0, OLDEST: 1, RANDOM: 2 };
const SOURCE_FILTER = { OPEN: 0, PRIVATE: 1, ALL: 2 };
const ACTIVE_DESKTOPS = remoteDesktops.filter(website => website.archive === '');
const MAX_ITEM_LOAD = 35;

// noFavicon is set by deployment/check_favicons.mjs
const Favicon = ({ website }) => (
  <img
    style={ { height: '30px' } }
    src={ website.noFavicon
      ? webDesktopsIcons(`./fallback/${FALLBACK_ICONS[website.icon]}`)
      : `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(website.url)}&size=48` }
    alt='website favicon'
  />
);

class WebDesktopsBody extends Component {
  constructor(props) {
    super(props);

    new Image().src = starIcon; // frontloading spinning star image

    this.overViewTimeout = undefined;

    this.bottomRef = createRef();

    this.state = {
      paginationIndex: 1,
      desktopsList: ACTIVE_DESKTOPS.toReversed(),
      sitesExplored: 0,
      overviewNumber: false,
      sortSelected: SORT_OPTIONS.NEWEST,
      sourceFilter: SOURCE_FILTER.ALL,
      filterView: false,
      searchView: false,
      searchInput: '',
      categoriesView: false,
      buttonSearchIcon: searchIcon,
      filterMap: [
        {
          filename: 'win3.gif',
          selected: true,
          description: 'Windows 3.x',
        },
        {
          filename: 'windows.gif',
          selected: true,
          description: 'Windows 9x',
        },
        {
          filename: 'windows_new.png',
          selected: true,
          description: 'XP/Vista/7/10',
        },
        {
          filename: 'windows11.gif',
          selected: true,
          description: 'Windows 11',
        },
        {
          filename: 'mac.gif',
          selected: true,
          description: 'Classic Mac OS',
        },
        {
          filename: 'mac_new.gif',
          selected: true,
          description: 'Mac OS X',
        },
        {
          filename: 'linux.gif',
          selected: true,
          description: 'GNU/Linux',
        },
        {
          filename: 'unix.gif',
          selected: true,
          description: 'Unix/Solaris',
        },
        {
          filename: 'amiga.gif',
          selected: true,
          description: 'Amiga',
        },
        {
          filename: 'atari.gif',
          selected: true,
          description: 'Atari ST',
        },
        {
          filename: 'next.gif',
          selected: true,
          description: 'NeXTSTEP',
        },
        {
          filename: 'IBM.gif',
          selected: true,
          description: 'IBM (OS/2)',
        },
        {
          filename: 'obscure.gif',
          selected: true,
          description: 'Unknown OS',
        },
      ],
      categoriesMap: [
        {
          code: 'top',
          selected: false,
          label: <div style={ { display: 'flex', alignItems: 'center' } }><img src={ starIcon } style={ { height: '28px', marginRight: '2px', marginLeft: '-5px' } } alt='star' />Top Picks</div>,
          tooltip: <span>{'A selection of notable'}<br />{'projects and standout designs'}</span>,
          button: {
            bgColor: '#FFD166',
            color: 'black',
          },
        },
        {
          code: 'uncanny',
          selected: false,
          label: 'Uncanny',
          tooltip: 'So good they\'d fool my grandma!',
          button: {
            bgColor: '#118AB2',
            color: 'white',
          },
        },
        {
          code: 'personal',
          selected: false,
          label: 'Personal',
          tooltip: 'Portfolios and personal sites',
          button: {
            bgColor: '#06D6A0',
            color: 'black',
          },
        },
        {
          code: 'misc',
          selected: false,
          label: 'Misc',
          tooltip: 'Tech showcase & miscellaneous',
          button: {
            bgColor: '#EF476F',
            color: 'white',
          },
        },
        {
          code: 'game',
          selected: false,
          label: 'Web games',
          tooltip: <span>{'Games that use'}<br />{'the desktop metaphor'}</span>,
          button: {
            bgColor: '#256D85',
            color: 'white',
          },
        },
        {
          code: 'tool',
          selected: false,
          label: 'Utilities',
          tooltip: 'Tools and useful web apps',
          button: {
            bgColor: '#FF87C1',
            color: 'black',
          },
        },
        {
          code: 'poc',
          selected: false,
          label: 'Concepts',
          tooltip: <span>{'Proof of concepts'}<br />{'and unconventional'}</span>,
          button: {
            bgColor: '#FF9650',
            color: 'black',
          },
        },
        {
          code: 'all',
          selected: true,
          label: 'All',
          tooltip: 'Every single one of them',
          button: {
            bgColor: '#9A9CC2',
            color: 'black',
          },
        },
      ],
    };
  }

  componentDidMount() {
    const { openWindow } = this.props;
    const { categoriesMap, filterMap } = this.state;

    const options = {
      root: null, // use the viewport
      threshold: 1.0,
    };

    this.observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        this.handleReachedBottom();
      }
    }, options);

    if (this.bottomRef.current) {
      this.observer.observe(this.bottomRef.current);
    }

    if (window.location.hash) {
      const hash = window.location.hash.split('?')[1];
      const urlParams = new URLSearchParams(hash);

      if (urlParams.has('os')) {
        const paramFilters = new Set(urlParams.get('os').split(','));

        const newFilterMap = filterMap.map((filter) => {
          const name = filter.filename.split('.')[0];

          return {
            ...filter,
            selected: paramFilters.has(name),
          };
        });

        this.setState({
          filterMap: newFilterMap,
        });
      }

      if (urlParams.has('filter')) {
        const filterParam = urlParams.get('filter');
        const filterIndex = SOURCE_FILTER[filterParam.toUpperCase()];

        if (filterIndex !== undefined) {
          this.filterBySourceCode(filterIndex);
        }
      }

      if (urlParams.has('sort')) {
        const sortParam = urlParams.get('sort');
        const sortIndex = SORT_OPTIONS[sortParam.toUpperCase()];

        if (sortIndex !== undefined) {
          this.changeSort(sortIndex);
        }
      }

      if (urlParams.has('categories')) {
        const categoriesParam = urlParams.get('categories');
        const categoriesIndex = categoriesMap
          .findIndex(category => category.code === categoriesParam.toLocaleLowerCase());

        if (categoriesIndex >= 0) {
          this.changeCategory(categoriesIndex);
        }
      }
    }

    if (localStorage.getItem('webdesktopsExplored') === null) {
      localStorage.setItem('webdesktopsExplored', JSON.stringify([]));
    } else {
      let listExplored = [];
      const previousListExplored = JSON.parse(localStorage.getItem('webdesktopsExplored'));
      const webDesktopsList = this.state.desktopsList.map(website => website.url);
      const websitesRemoved = _.difference(previousListExplored, webDesktopsList);

      listExplored = previousListExplored;

      if (websitesRemoved.length > 0) {
        listExplored = _.difference(previousListExplored, websitesRemoved);
        localStorage.setItem('webdesktopsExplored', JSON.stringify(listExplored));
      }

      this.setState({ sitesExplored: listExplored.length });
    }

    if (localStorage.getItem('showInfoFieldset') === null) {
      localStorage.setItem('showInfoFieldset', false);
      openWindow('webdesktopsAbout');
    }

    window.addEventListener('keydown', this.handleKeyFind);
  }

  componentDidUpdate() {
    if (this.bottomRef.current && this.observer) {
      this.observer.observe(this.bottomRef.current);
    }
  }

  componentWillUnmount = () => {
    const { closeWindow, isWindowOpened } = this.props;
    if (isWindowOpened('webdesktopsAbout')) {
      closeWindow('webdesktopsAbout');
    }

    if (this.overViewTimeout !== undefined) {
      clearTimeout(this.overViewTimeout);
    }

    if (this.observer) {
      this.observer.disconnect();
    }

    Util.clearURLParam();

    document.removeEventListener('keydown', this.handleKeyFind);
  }

  handleReachedBottom = () => {
    setTimeout(() => {
      this.setState(prev => ({ paginationIndex: prev.paginationIndex + 1 }));
    }, 1000);
  }

  handleKeyFind = (e) => {
    if ((e.ctrlKey && e.key.toLowerCase() === 'f')
      || (e.metaKey && e.key.toLowerCase() === 'f')) {
      this.toggleSearchView();
      e.preventDefault();
    }
  }

  displayUserNotes = (name, notes) => {
    if (notes !== '') {
      // eslint-disable-next-line no-alert
      alert(`User notes for ${name}:\n${notes.replace(/\n/g, ' ')}`);
    }
  }

  interceptOpenLink = ({ name, url, notes }) => {
    this.displayUserNotes(name, notes);
    this.registerWebsite(url);
  }

  registerWebsite = (url) => {
    const { openWindow } = this.props;

    const listExplored = JSON.parse(localStorage.getItem('webdesktopsExplored'));
    const exploredSet = new Set(listExplored);
    if (!exploredSet.has(url)) {
      listExplored.push(url);
      localStorage.setItem('webdesktopsExplored', JSON.stringify(listExplored));

      if (listExplored.length === ACTIVE_DESKTOPS.length) {
        openWindow('webdesktopsAlert', true);
      }

      this.setState({ sitesExplored: listExplored.length });
    }
  }

  renderSingleComputerIcon = website => (
    <a className='website-link' href={ website.url } target='_blank' onClick={ () => this.interceptOpenLink(website) } rel='noopener noreferrer'>
      <div className='computer-icon'>
        <img style={ { height: '79px' } } src={ webDesktopsIcons(`./${website.icon}`) } alt='single desktop icon' />
      </div>
      <div className='website-favicon' style={ { left: website.icon === 'windows_new.png' ? '8px' : '1px', bottom: ((website.icon === 'windows11.gif') || (website.icon === 'windows_new.png')) ? '70px' : '', transform: website.icon === 'windows_new.png' ? 'rotate(10deg)' : '' } }>
        <Favicon website={ website } />
      </div>
      <div className='website-name'>
        <span>{ website.name }</span>
      </div>
    </a>
  )

  getFilteredDesktops = () => {
    const {
      filterMap, desktopsList, sourceFilter, categoriesMap, searchInput,
    } = this.state;

    const selectedTypes = new Set(
      filterMap.filter(({ selected }) => selected).map(({ filename }) => filename),
    );
    const filteredByOSDesktops = desktopsList.filter(
      desktop => selectedTypes.has(desktop.icon),
    );

    const filteredBySource = filteredByOSDesktops.filter((desktop) => {
      if (sourceFilter === SOURCE_FILTER.OPEN) {
        return desktop.source !== '';
      }
      if (sourceFilter === SOURCE_FILTER.PRIVATE) {
        return desktop.source === '';
      }
      return true;
    });

    const selectedCategory = categoriesMap.find(categ => categ.selected);

    const filteredByCategory = filteredBySource.filter(
      desktop => desktop.tags.includes(selectedCategory.code),
    );

    const finalList = selectedCategory.code === 'all'
      ? filteredBySource
      : filteredByCategory;

    const filteredBySearch = finalList.filter((desktop) => {
      const desktopName = desktop.name.toLowerCase();
      const desktopUrl = desktop.url.toLowerCase();

      const normalizedInput = searchInput.toLowerCase();

      return desktopName.includes(normalizedInput) || desktopUrl.includes(normalizedInput);
    });

    if (searchInput === '') {
      return finalList;
    }

    return filteredBySearch;
  }

  openRandomURL = () => {
    const { sitesExplored } = this.state;

    const filteredDesktops = this.getFilteredDesktops();

    const listExplored = new Set(JSON.parse(localStorage.getItem('webdesktopsExplored')));

    let candidates = filteredDesktops;
    if (sitesExplored < filteredDesktops.length) {
      candidates = filteredDesktops.filter(({ url }) => !listExplored.has(url));
    }

    const randomWebsiteObj = _.sample(candidates);

    Util.openWebsiteURL({ url: randomWebsiteObj.url });
    this.interceptOpenLink(randomWebsiteObj);
  }

  renderAllIcons = (filteredDesktops) => {
    if (filteredDesktops.length === 0) {
      return <h1 style={ { textAlign: 'center' } }>Adjust the filter to display more websites...</h1>;
    }

    const desktopIcons = filteredDesktops.map(website => (
      <div
        className='single-icon'
        key={ `icon_${website.name}` }
      >
        { this.renderSingleComputerIcon(website) }
      </div>
    ));

    return desktopIcons;
  }

  setOverviewNumber = () => {
    this.setState({ overviewNumber: false });
  }

  setNumberOverviewTimeout = () => {
    this.setState({ overviewNumber: true });

    if (this.overViewTimeout !== undefined) {
      clearTimeout(this.overViewTimeout);
    }

    this.overViewTimeout = setTimeout(this.setOverviewNumber, 3000);
  }

  handleCheckboxChange = (e) => {
    const { filterMap } = this.state;

    const osTypeSelected = e.target.value;
    const mapIndex = filterMap.findIndex(({ filename }) => filename === osTypeSelected);

    const currentValue = filterMap[mapIndex].selected;
    const newFilterMap = _.set(filterMap, `[${mapIndex}].selected`, !currentValue);

    this.setNumberOverviewTimeout();

    const selectedOS = newFilterMap
      .filter(os => os.selected)
      .map(os => os.filename.split('.')[0]);

    if (selectedOS.length === filterMap.length) {
      Util.removeURLParam('os', this.props.windowName);
    } else {
      Util.setURLHistory('os', selectedOS.join(','), this.props.windowName);
    }

    this.setState({
      filterMap: newFilterMap,
    });
  }

  checkAll = (check) => {
    const { filterMap } = this.state;
    const newFilterMap = filterMap.map(osType => ({
      ...osType,
      selected: check,
    }));

    Util.removeURLParam('os', this.props.windowName);
    this.setNumberOverviewTimeout();

    this.setState({ filterMap: newFilterMap });
  }

  renderCheckboxes = () => {
    const { filterMap } = this.state;

    return filterMap.map(osType => (
      <Checkbox
        key={ `checkbox_${osType.filename}` }
        value={ osType.filename }
        label={ osType.description }
        checked={ osType.selected }
        onChange={ this.handleCheckboxChange }
        style={ { marginRight: '5px', marginLeft: '5px', cursor: `url(${blackCursor}), auto` } }
      />
    ));
  };

  filterBySourceCode = (filter) => {
    const filterKey = Object.keys(SOURCE_FILTER).find(key => SOURCE_FILTER[key] === filter);

    if (filterKey.toLowerCase() === 'all') {
      Util.removeURLParam('filter', this.props.windowName);
    } else {
      Util.setURLHistory('filter', filterKey.toLowerCase(), this.props.windowName);
    }

    this.setNumberOverviewTimeout();
    this.setState({ sourceFilter: filter });
  }

  changeSort = (newSortSelected) => {
    switch (newSortSelected) {
    case SORT_OPTIONS.NEWEST:
      this.setState({
        desktopsList: ACTIVE_DESKTOPS.toReversed(),
      });

      Util.removeURLParam('sort', this.props.windowName);

      break;
    case SORT_OPTIONS.OLDEST:
      this.setState({
        desktopsList: ACTIVE_DESKTOPS,
      });
      Util.setURLHistory('sort', 'oldest', this.props.windowName);
      break;
    default:
      this.setState({ desktopsList: _.shuffle(ACTIVE_DESKTOPS) });
      Util.setURLHistory('sort', 'random', this.props.windowName);
    }

    this.setState({ sortSelected: newSortSelected });
  }

  changeCategory = (index) => {
    const { categoriesMap } = this.state;

    const updatedCategoriesMap = categoriesMap.map((category, i) => ({
      ...category,
      selected: i === index,
    }));

    if (categoriesMap[index].code === 'all') {
      Util.removeURLParam('categories', this.props.windowName);
    } else {
      Util.setURLHistory('categories', categoriesMap[index].code, this.props.windowName);
    }

    this.setNumberOverviewTimeout();
    this.setState({ categoriesMap: updatedCategoriesMap });
  }

  renderCategoriesButtons = () => {
    const { categoriesMap } = this.state;
    return categoriesMap.map(
      (category, index) => <Tooltip key={ `radio_btn_${index}` } text={ category.tooltip } delay={ 500 }>
        <Button
          style={ {
            backgroundColor: category.button.bgColor,
            color: category.selected ? 'black' : category.button.color,
            borderRadius: '20px',
            width: '130px',
            height: '40px',
            display: 'flex',
          } }
          value={ category.code }
          active={ category.selected }
          onClick={ () => (!category.selected ? this.changeCategory(index) : null) }
        >{category.label}</Button>
      </Tooltip>,
    );
  }

  changeSearchInput = (e) => {
    this.setNumberOverviewTimeout();

    this.setState({ searchInput: e.target.value });
  }

  clearSearchInput = () => {
    this.setNumberOverviewTimeout();

    this.setState({ searchInput: '' });
  }

  renderCategoriesView = () => (<div className='main-categories-view'>
    <div className='categories-buttons-container'>
      { this.renderCategoriesButtons() }
    </div>
  </div>);

  renderSearchView = () => {
    const { searchInput } = this.state;
    return (<div className='main-search-view'>
      <div style={ { paddingBottom: '10px' } }>
        <span>Website name:</span>
      </div>
      <div style={ { display: 'flex', alignItems: 'center' } }>
        <TextField
          autoFocus
          value={ searchInput }
          shadow={ false }
          onChange={ this.changeSearchInput }
          className="search-input"
          style={ { marginRight: '10px' } }
        />
        <Button style={ { width: '110px' } } onClick={ this.clearSearchInput }>Clear</Button>
      </div>
    </div>);
  }

  renderFilterView = () => {
    const { sourceFilter } = this.state;
    const { sortSelected } = this.state;

    return (
      <div style={ { paddingBottom: '10px', fontStyle: 'bold' } }>
        <Fieldset label="Sort by" style={ { marginTop: '15px' } }>
          <div className='radio-buttons-container'>
            <div className='radio-buttons'>
              <Button
                fullWidth size={ 'md' }
                className='left-button'
                active={ sortSelected === SORT_OPTIONS.NEWEST }
                onClick={ () => (
                  sortSelected !== SORT_OPTIONS.NEWEST
                    ? this.changeSort(SORT_OPTIONS.NEWEST)
                    : null)
                }
              >Newest</Button>
            </div>
            <div className='radio-buttons'>
              <Button
                fullWidth size={ 'md' }
                className='center-button'
                active={ sortSelected === SORT_OPTIONS.OLDEST }
                onClick={ () => (sortSelected !== SORT_OPTIONS.OLDEST
                  ? this.changeSort(SORT_OPTIONS.OLDEST)
                  : null)
                }
              >Oldest</Button>
            </div>
            <div className='radio-buttons'>
              <Button
                fullWidth size={ 'md' }
                className='right-button'
                active={ sortSelected === SORT_OPTIONS.RANDOM }
                onClick={ () => (sortSelected !== SORT_OPTIONS.RANDOM
                  ? this.changeSort(SORT_OPTIONS.RANDOM)
                  : null)
                }
              >Random</Button>
            </div>
          </div>
        </Fieldset>
        <Fieldset label="Filter by source code" style={ { marginTop: '15px' } }>
          <div className='radio-buttons-container'>
            <div className='radio-buttons'>
              <Button
                fullWidth size={ 'md' }
                className='left-button'
                active={ sourceFilter === SOURCE_FILTER.OPEN }
                onClick={ () => (sourceFilter !== SOURCE_FILTER.OPEN
                  ? this.filterBySourceCode(SOURCE_FILTER.OPEN)
                  : null)
                }
              >Open Source</Button>
            </div>
            <div className='radio-buttons'>
              <Button
                fullWidth size={ 'md' }
                className='center-button'
                active={ sourceFilter === SOURCE_FILTER.PRIVATE }
                onClick={ () => (sourceFilter !== SOURCE_FILTER.PRIVATE
                  ? this.filterBySourceCode(SOURCE_FILTER.PRIVATE)
                  : null)
                }
              >Private</Button>
            </div>
            <div className='radio-buttons'>
              <Button
                fullWidth size={ 'md' }
                className='right-button'
                active={ sourceFilter === SOURCE_FILTER.ALL }
                onClick={ () => (sourceFilter !== SOURCE_FILTER.ALL
                  ? this.filterBySourceCode(SOURCE_FILTER.ALL)
                  : null)
                }
              >All</Button>
            </div>
          </div>
        </Fieldset>
        <Fieldset label="Filter by interface" style={ { marginTop: '15px' } }>
          <div className='checkbox-container'>
            { this.renderCheckboxes() }
          </div>
          <div className='filter-buttons-container'>
            <div className='filter-buttons'>
              <Button style={ { width: '110px' } } size={ 'md' } onClick={ () => this.checkAll(false) }>Uncheck All</Button>
              <Button style={ { width: '110px' } } size={ 'md' } onClick={ () => this.checkAll(true) }>Check All</Button>
            </div>
          </div>
        </Fieldset>
      </div>
    );
  }

  renderDeskNumberOverview = (filteredCount) => {
    const totalDesktops = ACTIVE_DESKTOPS.length;

    return (<div className='desktop-number-overview'>
      <span>Websites selected: <b>{filteredCount}</b>/{totalDesktops}</span>
    </div>);
  }

  toggleFilterView = () => {
    this.setState({
      filterView: !this.state.filterView,
      categoriesView: false,
      searchView: false,
    });
  }

  toggleCategoriesView = () => {
    this.setState({
      categoriesView: !this.state.categoriesView,
      filterView: false,
      searchView: false,
    });
  }

  toggleSearchView = () => {
    this.setState({
      searchView: !this.state.searchView,
      filterView: false,
      categoriesView: false,
    });
  }

  renderTopMenu = () => {
    const { filterView, categoriesView, searchView } = this.state;

    return (<div>
      { filterView && this.renderFilterView() }
      { categoriesView && this.renderCategoriesView() }
      { searchView && this.renderSearchView() }
      <div style={ { display: (filterView || categoriesView || searchView) ? 'block' : 'none', textAlign: 'center', paddingBottom: '10px' } }>
        <Button
          size='sm'
          style={ { width: '50px' } }
          onClick={ () => {
            if (filterView) this.toggleFilterView();
            if (categoriesView) this.toggleCategoriesView();
            if (searchView) this.toggleSearchView();
          } }
        >
          <span>▲</span>
        </Button>
      </div>
    </div>);
  }

  getPaginatedItems = (filteredDesktops) => {
    const { paginationIndex } = this.state;

    const rightIndex = MAX_ITEM_LOAD * paginationIndex;

    const paginated = filteredDesktops.slice(0, rightIndex);
    return paginated;
  }

  renderDialupAnimation = () => (<div className='dialup-animation'>
    <img src={ laptopIcon } alt='laptop' className='dialup-icons' />
    <div className='dialup-connection-wrapper'>
      <img src={ connectionIcon } alt='connection' className='dialup-connection-icon' />
      <div className='connection-pixel pixel-ltr' />
    </div>
    <img src={ modemIcon } alt='modem' className='dialup-icons' />
    <div className='dialup-connection-wrapper'>
      <img src={ connectionIcon } alt='connection' className='dialup-connection-icon' />
      <div className='connection-pixel pixel-rtl' />
    </div>
    <img src={ desktopsDirectoryIcon } alt='desktops directory' className='dialup-icons' />
  </div>);

  render = () => {
    const { openWindow } = this.props;
    const {
      desktopsList, sitesExplored, filterView, filterMap, searchView, searchInput,
      categoriesView, categoriesMap, sourceFilter, overviewNumber, buttonSearchIcon,
    } = this.state;

    const categoriesSelected = categoriesMap.some(({ code, selected }) => code !== 'all' && selected);
    const filteredList = filterMap.some(({ selected }) => !selected)
      || sourceFilter !== SOURCE_FILTER.ALL;

    const exploredPercentage = Math.floor((sitesExplored * 100) / desktopsList.length);
    const filteredDesktops = this.getFilteredDesktops();
    const filteredCount = filteredDesktops.length;
    const paginatedDesktops = this.getPaginatedItems(filteredDesktops);
    const showDialup = paginatedDesktops.length < filteredDesktops.length
      && filteredDesktops.length > MAX_ITEM_LOAD;

    return (
      <React.Fragment>
        <div className='toolbar-container'>
          <Toolbar style={ { display: 'flex', flexWrap: 'wrap' } }>
            <Button onClick={ this.openRandomURL } variant="menu" disabled={ filteredCount === 0 }>
              <img src={ hyperlinkIcon } alt='hyperlink' style={ { paddingRight: '4px' } } />Random
            </Button>
            <Button onClick={ this.toggleCategoriesView } active={ categoriesView } variant="menu" style={ {
              fontWeight: categoriesSelected ? 'bold' : 'normal', display: 'flex', alignItems: 'center',
            } }>
              <div style={ { display: 'flex', alignItems: 'center' } }>
                <img src={ categoriesIcon } alt='hyperlink' style={ { paddingRight: '7px' } } />
                <span>Categories</span>
              </div>
            </Button>
            <Button onClick={ this.toggleFilterView } active={ filterView } variant="menu" style={ { fontWeight: filteredList ? 'bold' : 'normal' } }>
              <img src={ gearIcon } alt='hyperlink' style={ { paddingRight: '7px' } } />Settings
            </Button>
            <Button
              onClick={ this.toggleSearchView }
              onMouseOver={ () => { this.setState({ buttonSearchIcon: searchAnimatedIcon }); } }
              onMouseLeave={ () => { this.setState({ buttonSearchIcon: searchIcon }); } }
              active={ searchView } variant="menu" style={ { fontWeight: searchInput === '' ? 'normal' : 'bold' } }>
              <img src={ buttonSearchIcon } alt='hyperlink' style={ { paddingRight: '7px', height: '25px' } } />Search
            </Button>
            <Button onClick={ () => openWindow('webdesktopsAbout', true) } variant="menu">
              <img src={ infoIcon } alt='info' style={ { paddingRight: '4px' } } />About
            </Button>
          </Toolbar>
        </div>
        { this.renderTopMenu() }
        <Cutout className='awesome-gui-cutoutbg'>
          <div className='awesome-gui-icons-container'>
            {this.renderAllIcons(paginatedDesktops)}
          </div>
          { overviewNumber ? this.renderDeskNumberOverview(filteredCount) : null }
          { showDialup ? this.renderDialupAnimation() : null }
          { showDialup ? <div ref={ this.bottomRef } style={ { height: '10px', background: 'transparent' } } /> : null }
        </Cutout>
        <Cutout style={ { backgroundColor: '#c7c7df', marginBottom: '3px' } }>
          <div className='progress-content' style={ { width: `${exploredPercentage}%` } }></div>
          <div className='screen-footer'>
            <span>{sitesExplored} of {desktopsList.length} websites visited</span>
          </div>
        </Cutout>
      </React.Fragment>
    );
  }
}

export { WebDesktopsHeader, WebDesktopsBody };
