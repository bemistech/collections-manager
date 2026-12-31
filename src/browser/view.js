/**
 * Streaming-style collection rail and post carousels (Embla).
 */
import EmblaCarousel from 'embla-carousel';

const reduceMotion = window.matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

const RAIL_OPTIONS = {
	align: 'start',
	containScroll: 'trimSnaps',
	dragFree: ! reduceMotion,
	duration: reduceMotion ? 0 : 28,
	skipSnaps: true,
	watchSlides: false,
};

const CAROUSEL_OPTIONS = {
	align: 'start',
	containScroll: 'trimSnaps',
	duration: reduceMotion ? 0 : 32,
	skipSnaps: true,
	watchSlides: false,
};

const VIEW_MS = 1000;

/**
 * Report collection_view, collection_open and collection_click as a browser event, plus the
 * data layer (Google Tag Manager) or gtag (Google Analytics), whichever Settings picks.
 * A view is half the collection's tile on screen for one second, once per page load.
 *
 * @param {HTMLElement}   root Collections Browser block.
 * @param {HTMLElement[]} tabs Collection tiles.
 */
function initTracking( root, tabs ) {
	function track( event, id, item = '', url = '' ) {
		const tab = tabs.find( ( el ) => el.dataset.collectionId === id );
		const label = tab && tab.querySelector( '.cm-browser__tab-label' );
		// The item fields are always set so Tag Manager never reuses an earlier click's values.
		const details = {
			collection_placement: root.dataset.cmPlacement || '',
			collection_name: label ? label.textContent.trim() : '',
			collection_id: id,
			collection_item: item,
			collection_item_url: url,
		};
		const destination = root.dataset.cmTracking;

		if ( destination === 'gtm' ) {
			window.dataLayer = window.dataLayer || [];
			window.dataLayer.push( { event, ...details } );
		} else if ( destination === 'ga' && typeof window.gtag === 'function' ) {
			window.gtag( 'event', event, details );
		}

		root.dispatchEvent(
			new window.CustomEvent( 'collections-manager:track', {
				bubbles: true,
				detail: { event, ...details },
			} )
		);
	}

	// Bound after the tiles' own click handlers, so aria-expanded is already current.
	tabs.forEach( ( tab ) => {
		tab.addEventListener( 'click', () => {
			if ( tab.getAttribute( 'aria-expanded' ) === 'true' ) {
				track( 'collection_open', tab.dataset.collectionId );
			}
		} );
	} );

	function onCardClick( event ) {
		// auxclick also fires for right-clicks; only a middle-click opens the link.
		if ( event.type === 'auxclick' && event.button !== 1 ) {
			return;
		}
		const card = event.target.closest( '.cm-browser__card' );
		if ( ! card ) {
			return;
		}
		// The first text node leaves out the "(opens in a new tab)" note.
		const title = card.querySelector( '.cm-browser__card-title' );
		track(
			'collection_click',
			card.closest( '.cm-browser__panel' ).dataset.collectionId,
			title && title.firstChild ? title.firstChild.textContent.trim() : '',
			card.href
		);
	}
	root.addEventListener( 'click', onCardClick );
	root.addEventListener( 'auxclick', onCardClick );

	if ( ! window.IntersectionObserver ) {
		return;
	}

	const timers = new Map();
	const observer = new window.IntersectionObserver(
		( entries ) => {
			entries.forEach( ( { target, intersectionRatio } ) => {
				window.clearTimeout( timers.get( target ) );
				if ( intersectionRatio >= 0.5 ) {
					startTimer( target );
				}
			} );
		},
		{ threshold: 0.5 }
	);

	function startTimer( tab ) {
		timers.set(
			tab,
			window.setTimeout( () => {
				if ( document.hidden ) {
					startTimer( tab );
					return;
				}
				observer.unobserve( tab );
				track( 'collection_view', tab.dataset.collectionId );
			}, VIEW_MS )
		);
	}

	tabs.forEach( ( tab ) => observer.observe( tab ) );
}

function initBrowser( root ) {
	const tabs = Array.from( root.querySelectorAll( '.cm-browser__tab' ) );
	const stage = root.querySelector( '.cm-browser__stage' );
	const panels = Array.from( root.querySelectorAll( '.cm-browser__panel' ) );
	if ( ! tabs.length || ! stage ) {
		return;
	}

	function bindSlider( viewport, prev, next, options, keyboardRoot ) {
		if ( ! viewport ) {
			return null;
		}

		const embla = EmblaCarousel( viewport, options );
		const keysRoot = keyboardRoot || viewport;
		const syncNav = () => {
			const canPrev = embla.canScrollPrev();
			const canNext = embla.canScrollNext();
			if ( prev ) {
				prev.hidden = ! canPrev;
				prev.disabled = ! canPrev;
			}
			if ( next ) {
				next.hidden = ! canNext;
				next.disabled = ! canNext;
			}
		};

		embla.on( 'select', syncNav );
		embla.on( 'reInit', syncNav );
		syncNav();

		if ( prev ) {
			prev.addEventListener( 'click', () => embla.scrollPrev() );
		}
		if ( next ) {
			next.addEventListener( 'click', () => embla.scrollNext() );
		}

		keysRoot.addEventListener( 'keydown', ( event ) => {
			if ( event.altKey || event.ctrlKey || event.metaKey ) {
				return;
			}
			if ( event.key === 'ArrowLeft' ) {
				event.preventDefault();
				embla.scrollPrev();
			} else if ( event.key === 'ArrowRight' ) {
				event.preventDefault();
				embla.scrollNext();
			}
		} );

		viewport.addEventListener( 'focusin', ( event ) => {
			const slides = embla.slideNodes();
			const index = slides.findIndex( ( slide ) => slide.contains( event.target ) );
			if ( index >= 0 && ! embla.slidesInView().includes( index ) ) {
				embla.scrollTo( index );
			}
		} );

		return embla;
	}

	const rail = root.querySelector( '.cm-browser__rail' );
	const railViewport = root.querySelector( '.cm-browser__rail-viewport' );
	const railEmbla =
		rail && railViewport
			? bindSlider(
					railViewport,
					rail.querySelector( ':scope > .cm-browser__nav--prev' ),
					rail.querySelector( ':scope > .cm-browser__nav--next' ),
					RAIL_OPTIONS,
					rail
			  )
			: null;

	const carousels = new Map();

	root.querySelectorAll( '.cm-browser__carousel' ).forEach( ( carousel ) => {
		const embla = bindSlider(
			carousel.querySelector( '.cm-browser__viewport' ),
			carousel.querySelector( '.cm-browser__nav--prev' ),
			carousel.querySelector( '.cm-browser__nav--next' ),
			CAROUSEL_OPTIONS,
			carousel
		);
		const panel = carousel.closest( '.cm-browser__panel' );
		if ( embla && panel ) {
			carousels.set( panel.dataset.collectionId, embla );
		}
	} );

	function setPanelOpen( panel, open ) {
		panel.hidden = ! open;
		if ( open ) {
			panel.removeAttribute( 'inert' );
		} else {
			panel.setAttribute( 'inert', '' );
		}
	}

	function syncRail() {
		if ( ! railEmbla ) {
			return;
		}
		const snap = railEmbla.selectedScrollSnap();
		railEmbla.reInit();
		railEmbla.scrollTo( snap, true );
	}

	function afterRailSettle( callback ) {
		if ( reduceMotion ) {
			callback();
			return;
		}
		window.setTimeout( callback, 560 );
	}

	function activatePanel( id ) {
		panels.forEach( ( panel ) => {
			setPanelOpen( panel, panel.dataset.collectionId === id );
		} );
		const embla = carousels.get( id );
		if ( ! embla ) {
			return;
		}
		embla.reInit();
		embla.scrollTo( 0, true );
	}

	let swapTimer = 0;

	function switchCollection( id ) {
		const inner = stage.querySelector( '.cm-browser__stage-inner' );
		const next = panels.find( ( panel ) => panel.dataset.collectionId === id );

		tabs.forEach( ( tab ) => {
			tab.setAttribute(
				'aria-expanded',
				tab.dataset.collectionId === id ? 'true' : 'false'
			);
		} );

		window.clearTimeout( swapTimer );

		if ( reduceMotion || ! inner || ! next ) {
			activatePanel( id );
			return;
		}

		const fromHeight = inner.getBoundingClientRect().height;
		inner.style.height = fromHeight + 'px';
		inner.classList.add( 'is-swapping' );

		swapTimer = window.setTimeout( () => {
			activatePanel( id );
			window.requestAnimationFrame( () => {
				const toHeight = next.getBoundingClientRect().height;
				inner.classList.remove( 'is-swapping' );
				inner.style.height = Math.max( toHeight, 0 ) + 'px';

				const release = ( event ) => {
					if ( event && event.propertyName && event.propertyName !== 'height' ) {
						return;
					}
					inner.style.height = '';
					inner.removeEventListener( 'transitionend', release );
				};
				inner.addEventListener( 'transitionend', release );
				window.setTimeout( () => release(), 420 );
			} );
		}, 180 );
	}

	function closeAll( restoreFocus ) {
		const openTab = tabs.find( ( tab ) => tab.getAttribute( 'aria-expanded' ) === 'true' );
		window.clearTimeout( swapTimer );
		const inner = stage.querySelector( '.cm-browser__stage-inner' );
		if ( inner ) {
			inner.classList.remove( 'is-swapping' );
			inner.style.height = '';
		}
		root.classList.remove( 'is-open' );
		stage.classList.remove( 'is-open' );
		tabs.forEach( ( tab ) => tab.setAttribute( 'aria-expanded', 'false' ) );
		panels.forEach( ( panel ) => setPanelOpen( panel, false ) );
		afterRailSettle( syncRail );
		if ( restoreFocus && openTab ) {
			openTab.focus();
		}
	}

	function openCollection( id, fromTab ) {
		const alreadyOpen = tabs.some(
			( tab ) =>
				tab.getAttribute( 'aria-expanded' ) === 'true' &&
				tab.dataset.collectionId === id
		);
		if ( alreadyOpen ) {
			closeAll( false );
			return;
		}

		const wasOpen = root.classList.contains( 'is-open' );
		if ( wasOpen ) {
			switchCollection( id );
			return;
		}

		root.classList.add( 'is-open' );
		stage.classList.add( 'is-open' );
		tabs.forEach( ( tab ) => {
			tab.setAttribute(
				'aria-expanded',
				tab.dataset.collectionId === id ? 'true' : 'false'
			);
		} );
		panels.forEach( ( panel ) => {
			setPanelOpen( panel, panel.dataset.collectionId === id );
		} );

		if ( ! fromTab ) {
			const panel = panels.find( ( item ) => item.dataset.collectionId === id );
			if ( panel ) {
				panel.focus();
			}
		}

		afterRailSettle( syncRail );

		const embla = carousels.get( id );
		if ( ! embla ) {
			return;
		}

		const settle = () => {
			embla.reInit();
			embla.scrollTo( 0, true );
		};

		if ( reduceMotion ) {
			settle();
			return;
		}

		window.setTimeout( settle, 620 );
		const onStageEnd = ( event ) => {
			if ( event.target !== stage || event.propertyName !== 'grid-template-rows' ) {
				return;
			}
			stage.removeEventListener( 'transitionend', onStageEnd );
			settle();
		};
		stage.addEventListener( 'transitionend', onStageEnd );
	}

	tabs.forEach( ( tab ) => {
		tab.addEventListener( 'click', () => {
			openCollection( tab.dataset.collectionId, tab );
		} );
	} );

	root.querySelectorAll( '.cm-browser__close' ).forEach( ( button ) => {
		button.addEventListener( 'click', () => closeAll( true ) );
	} );

	root.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' && root.classList.contains( 'is-open' ) ) {
			event.preventDefault();
			closeAll( true );
		}
	} );

	initTracking( root, tabs );
}

document.querySelectorAll( '.cm-browser' ).forEach( initBrowser );
