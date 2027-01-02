/* Curiosity and asking questions lab. Needs three.js r128 (three.min.js). Includes three.js r128 example add-ons (MIT). */
/* ===== lib/OrbitControls ===== */
( function () {

	// Unlike TrackballControls, it maintains the "up" direction object.up (+Y by default).
	//
	//    Orbit - left mouse / touch: one-finger move
	//    Zoom - middle mouse, or mousewheel / touch: two-finger spread or squish
	//    Pan - right mouse, or left mouse + ctrl/meta/shiftKey, or arrow keys / touch: two-finger move

	const _changeEvent = {
		type: 'change'
	};
	const _startEvent = {
		type: 'start'
	};
	const _endEvent = {
		type: 'end'
	};

	class OrbitControls extends THREE.EventDispatcher {

		constructor( object, domElement ) {

			super();
			if ( domElement === undefined ) console.warn( 'THREE.OrbitControls: The second parameter "domElement" is now mandatory.' );
			if ( domElement === document ) console.error( 'THREE.OrbitControls: "document" should not be used as the target "domElement". Please use "renderer.domElement" instead.' );
			this.object = object;
			this.domElement = domElement; // Set to false to disable this control

			this.enabled = true; // "target" sets the location of focus, where the object orbits around

			this.target = new THREE.Vector3(); // How far you can dolly in and out ( PerspectiveCamera only )

			this.minDistance = 0;
			this.maxDistance = Infinity; // How far you can zoom in and out ( OrthographicCamera only )

			this.minZoom = 0;
			this.maxZoom = Infinity; // How far you can orbit vertically, upper and lower limits.
			// Range is 0 to Math.PI radians.

			this.minPolarAngle = 0; // radians

			this.maxPolarAngle = Math.PI; // radians
			// How far you can orbit horizontally, upper and lower limits.
			// If set, the interval [ min, max ] must be a sub-interval of [ - 2 PI, 2 PI ], with ( max - min < 2 PI )

			this.minAzimuthAngle = - Infinity; // radians

			this.maxAzimuthAngle = Infinity; // radians
			// Set to true to enable damping (inertia)
			// If damping is enabled, you must call controls.update() in your animation loop

			this.enableDamping = false;
			this.dampingFactor = 0.05; // This option actually enables dollying in and out; left as "zoom" for backwards compatibility.
			// Set to false to disable zooming

			this.enableZoom = true;
			this.zoomSpeed = 1.0; // Set to false to disable rotating

			this.enableRotate = true;
			this.rotateSpeed = 1.0; // Set to false to disable panning

			this.enablePan = true;
			this.panSpeed = 1.0;
			this.screenSpacePanning = true; // if false, pan orthogonal to world-space direction camera.up

			this.keyPanSpeed = 7.0; // pixels moved per arrow key push
			// Set to true to automatically rotate around the target
			// If auto-rotate is enabled, you must call controls.update() in your animation loop

			this.autoRotate = false;
			this.autoRotateSpeed = 2.0; // 30 seconds per orbit when fps is 60
			// The four arrow keys

			this.keys = {
				LEFT: 'ArrowLeft',
				UP: 'ArrowUp',
				RIGHT: 'ArrowRight',
				BOTTOM: 'ArrowDown'
			}; // Mouse buttons

			this.mouseButtons = {
				LEFT: THREE.MOUSE.ROTATE,
				MIDDLE: THREE.MOUSE.DOLLY,
				RIGHT: THREE.MOUSE.PAN
			}; // Touch fingers

			this.touches = {
				ONE: THREE.TOUCH.ROTATE,
				TWO: THREE.TOUCH.DOLLY_PAN
			}; // for reset

			this.target0 = this.target.clone();
			this.position0 = this.object.position.clone();
			this.zoom0 = this.object.zoom; // the target DOM element for key events

			this._domElementKeyEvents = null; //
			// public methods
			//

			this.getPolarAngle = function () {

				return spherical.phi;

			};

			this.getAzimuthalAngle = function () {

				return spherical.theta;

			};

			this.listenToKeyEvents = function ( domElement ) {

				domElement.addEventListener( 'keydown', onKeyDown );
				this._domElementKeyEvents = domElement;

			};

			this.saveState = function () {

				scope.target0.copy( scope.target );
				scope.position0.copy( scope.object.position );
				scope.zoom0 = scope.object.zoom;

			};

			this.reset = function () {

				scope.target.copy( scope.target0 );
				scope.object.position.copy( scope.position0 );
				scope.object.zoom = scope.zoom0;
				scope.object.updateProjectionMatrix();
				scope.dispatchEvent( _changeEvent );
				scope.update();
				state = STATE.NONE;

			}; // this method is exposed, but perhaps it would be better if we can make it private...


			this.update = function () {

				const offset = new THREE.Vector3(); // so camera.up is the orbit axis

				const quat = new THREE.Quaternion().setFromUnitVectors( object.up, new THREE.Vector3( 0, 1, 0 ) );
				const quatInverse = quat.clone().invert();
				const lastPosition = new THREE.Vector3();
				const lastQuaternion = new THREE.Quaternion();
				const twoPI = 2 * Math.PI;
				return function update() {

					const position = scope.object.position;
					offset.copy( position ).sub( scope.target ); // rotate offset to "y-axis-is-up" space

					offset.applyQuaternion( quat ); // angle from z-axis around y-axis

					spherical.setFromVector3( offset );

					if ( scope.autoRotate && state === STATE.NONE ) {

						rotateLeft( getAutoRotationAngle() );

					}

					if ( scope.enableDamping ) {

						spherical.theta += sphericalDelta.theta * scope.dampingFactor;
						spherical.phi += sphericalDelta.phi * scope.dampingFactor;

					} else {

						spherical.theta += sphericalDelta.theta;
						spherical.phi += sphericalDelta.phi;

					} // restrict theta to be between desired limits


					let min = scope.minAzimuthAngle;
					let max = scope.maxAzimuthAngle;

					if ( isFinite( min ) && isFinite( max ) ) {

						if ( min < - Math.PI ) min += twoPI; else if ( min > Math.PI ) min -= twoPI;
						if ( max < - Math.PI ) max += twoPI; else if ( max > Math.PI ) max -= twoPI;

						if ( min <= max ) {

							spherical.theta = Math.max( min, Math.min( max, spherical.theta ) );

						} else {

							spherical.theta = spherical.theta > ( min + max ) / 2 ? Math.max( min, spherical.theta ) : Math.min( max, spherical.theta );

						}

					} // restrict phi to be between desired limits


					spherical.phi = Math.max( scope.minPolarAngle, Math.min( scope.maxPolarAngle, spherical.phi ) );
					spherical.makeSafe();
					spherical.radius *= scale; // restrict radius to be between desired limits

					spherical.radius = Math.max( scope.minDistance, Math.min( scope.maxDistance, spherical.radius ) ); // move target to panned location

					if ( scope.enableDamping === true ) {

						scope.target.addScaledVector( panOffset, scope.dampingFactor );

					} else {

						scope.target.add( panOffset );

					}

					offset.setFromSpherical( spherical ); // rotate offset back to "camera-up-vector-is-up" space

					offset.applyQuaternion( quatInverse );
					position.copy( scope.target ).add( offset );
					scope.object.lookAt( scope.target );

					if ( scope.enableDamping === true ) {

						sphericalDelta.theta *= 1 - scope.dampingFactor;
						sphericalDelta.phi *= 1 - scope.dampingFactor;
						panOffset.multiplyScalar( 1 - scope.dampingFactor );

					} else {

						sphericalDelta.set( 0, 0, 0 );
						panOffset.set( 0, 0, 0 );

					}

					scale = 1; // update condition is:
					// min(camera displacement, camera rotation in radians)^2 > EPS
					// using small-angle approximation cos(x/2) = 1 - x^2 / 8

					if ( zoomChanged || lastPosition.distanceToSquared( scope.object.position ) > EPS || 8 * ( 1 - lastQuaternion.dot( scope.object.quaternion ) ) > EPS ) {

						scope.dispatchEvent( _changeEvent );
						lastPosition.copy( scope.object.position );
						lastQuaternion.copy( scope.object.quaternion );
						zoomChanged = false;
						return true;

					}

					return false;

				};

			}();

			this.dispose = function () {

				scope.domElement.removeEventListener( 'contextmenu', onContextMenu );
				scope.domElement.removeEventListener( 'pointerdown', onPointerDown );
				scope.domElement.removeEventListener( 'wheel', onMouseWheel );
				scope.domElement.removeEventListener( 'touchstart', onTouchStart );
				scope.domElement.removeEventListener( 'touchend', onTouchEnd );
				scope.domElement.removeEventListener( 'touchmove', onTouchMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointerup', onPointerUp );

				if ( scope._domElementKeyEvents !== null ) {

					scope._domElementKeyEvents.removeEventListener( 'keydown', onKeyDown );

				} //scope.dispatchEvent( { type: 'dispose' } ); // should this be added here?

			}; //
			// internals
			//


			const scope = this;
			const STATE = {
				NONE: - 1,
				ROTATE: 0,
				DOLLY: 1,
				PAN: 2,
				TOUCH_ROTATE: 3,
				TOUCH_PAN: 4,
				TOUCH_DOLLY_PAN: 5,
				TOUCH_DOLLY_ROTATE: 6
			};
			let state = STATE.NONE;
			const EPS = 0.000001; // current position in spherical coordinates

			const spherical = new THREE.Spherical();
			const sphericalDelta = new THREE.Spherical();
			let scale = 1;
			const panOffset = new THREE.Vector3();
			let zoomChanged = false;
			const rotateStart = new THREE.Vector2();
			const rotateEnd = new THREE.Vector2();
			const rotateDelta = new THREE.Vector2();
			const panStart = new THREE.Vector2();
			const panEnd = new THREE.Vector2();
			const panDelta = new THREE.Vector2();
			const dollyStart = new THREE.Vector2();
			const dollyEnd = new THREE.Vector2();
			const dollyDelta = new THREE.Vector2();

			function getAutoRotationAngle() {

				return 2 * Math.PI / 60 / 60 * scope.autoRotateSpeed;

			}

			function getZoomScale() {

				return Math.pow( 0.95, scope.zoomSpeed );

			}

			function rotateLeft( angle ) {

				sphericalDelta.theta -= angle;

			}

			function rotateUp( angle ) {

				sphericalDelta.phi -= angle;

			}

			const panLeft = function () {

				const v = new THREE.Vector3();
				return function panLeft( distance, objectMatrix ) {

					v.setFromMatrixColumn( objectMatrix, 0 ); // get X column of objectMatrix

					v.multiplyScalar( - distance );
					panOffset.add( v );

				};

			}();

			const panUp = function () {

				const v = new THREE.Vector3();
				return function panUp( distance, objectMatrix ) {

					if ( scope.screenSpacePanning === true ) {

						v.setFromMatrixColumn( objectMatrix, 1 );

					} else {

						v.setFromMatrixColumn( objectMatrix, 0 );
						v.crossVectors( scope.object.up, v );

					}

					v.multiplyScalar( distance );
					panOffset.add( v );

				};

			}(); // deltaX and deltaY are in pixels; right and down are positive


			const pan = function () {

				const offset = new THREE.Vector3();
				return function pan( deltaX, deltaY ) {

					const element = scope.domElement;

					if ( scope.object.isPerspectiveCamera ) {

						// perspective
						const position = scope.object.position;
						offset.copy( position ).sub( scope.target );
						let targetDistance = offset.length(); // half of the fov is center to top of screen

						targetDistance *= Math.tan( scope.object.fov / 2 * Math.PI / 180.0 ); // we use only clientHeight here so aspect ratio does not distort speed

						panLeft( 2 * deltaX * targetDistance / element.clientHeight, scope.object.matrix );
						panUp( 2 * deltaY * targetDistance / element.clientHeight, scope.object.matrix );

					} else if ( scope.object.isOrthographicCamera ) {

						// orthographic
						panLeft( deltaX * ( scope.object.right - scope.object.left ) / scope.object.zoom / element.clientWidth, scope.object.matrix );
						panUp( deltaY * ( scope.object.top - scope.object.bottom ) / scope.object.zoom / element.clientHeight, scope.object.matrix );

					} else {

						// camera neither orthographic nor perspective
						console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.' );
						scope.enablePan = false;

					}

				};

			}();

			function dollyOut( dollyScale ) {

				if ( scope.object.isPerspectiveCamera ) {

					scale /= dollyScale;

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom * dollyScale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
					scope.enableZoom = false;

				}

			}

			function dollyIn( dollyScale ) {

				if ( scope.object.isPerspectiveCamera ) {

					scale *= dollyScale;

				} else if ( scope.object.isOrthographicCamera ) {

					scope.object.zoom = Math.max( scope.minZoom, Math.min( scope.maxZoom, scope.object.zoom / dollyScale ) );
					scope.object.updateProjectionMatrix();
					zoomChanged = true;

				} else {

					console.warn( 'WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.' );
					scope.enableZoom = false;

				}

			} //
			// event callbacks - update the object state
			//


			function handleMouseDownRotate( event ) {

				rotateStart.set( event.clientX, event.clientY );

			}

			function handleMouseDownDolly( event ) {

				dollyStart.set( event.clientX, event.clientY );

			}

			function handleMouseDownPan( event ) {

				panStart.set( event.clientX, event.clientY );

			}

			function handleMouseMoveRotate( event ) {

				rotateEnd.set( event.clientX, event.clientY );
				rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );
				const element = scope.domElement;
				rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

				rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );
				rotateStart.copy( rotateEnd );
				scope.update();

			}

			function handleMouseMoveDolly( event ) {

				dollyEnd.set( event.clientX, event.clientY );
				dollyDelta.subVectors( dollyEnd, dollyStart );

				if ( dollyDelta.y > 0 ) {

					dollyOut( getZoomScale() );

				} else if ( dollyDelta.y < 0 ) {

					dollyIn( getZoomScale() );

				}

				dollyStart.copy( dollyEnd );
				scope.update();

			}

			function handleMouseMovePan( event ) {

				panEnd.set( event.clientX, event.clientY );
				panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );
				pan( panDelta.x, panDelta.y );
				panStart.copy( panEnd );
				scope.update();

			}

			function handleMouseUp( ) { // no-op
			}

			function handleMouseWheel( event ) {

				if ( event.deltaY < 0 ) {

					dollyIn( getZoomScale() );

				} else if ( event.deltaY > 0 ) {

					dollyOut( getZoomScale() );

				}

				scope.update();

			}

			function handleKeyDown( event ) {

				let needsUpdate = false;

				switch ( event.code ) {

					case scope.keys.UP:
						pan( 0, scope.keyPanSpeed );
						needsUpdate = true;
						break;

					case scope.keys.BOTTOM:
						pan( 0, - scope.keyPanSpeed );
						needsUpdate = true;
						break;

					case scope.keys.LEFT:
						pan( scope.keyPanSpeed, 0 );
						needsUpdate = true;
						break;

					case scope.keys.RIGHT:
						pan( - scope.keyPanSpeed, 0 );
						needsUpdate = true;
						break;

				}

				if ( needsUpdate ) {

					// prevent the browser from scrolling on cursor keys
					event.preventDefault();
					scope.update();

				}

			}

			function handleTouchStartRotate( event ) {

				if ( event.touches.length == 1 ) {

					rotateStart.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					rotateStart.set( x, y );

				}

			}

			function handleTouchStartPan( event ) {

				if ( event.touches.length == 1 ) {

					panStart.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					panStart.set( x, y );

				}

			}

			function handleTouchStartDolly( event ) {

				const dx = event.touches[ 0 ].pageX - event.touches[ 1 ].pageX;
				const dy = event.touches[ 0 ].pageY - event.touches[ 1 ].pageY;
				const distance = Math.sqrt( dx * dx + dy * dy );
				dollyStart.set( 0, distance );

			}

			function handleTouchStartDollyPan( event ) {

				if ( scope.enableZoom ) handleTouchStartDolly( event );
				if ( scope.enablePan ) handleTouchStartPan( event );

			}

			function handleTouchStartDollyRotate( event ) {

				if ( scope.enableZoom ) handleTouchStartDolly( event );
				if ( scope.enableRotate ) handleTouchStartRotate( event );

			}

			function handleTouchMoveRotate( event ) {

				if ( event.touches.length == 1 ) {

					rotateEnd.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					rotateEnd.set( x, y );

				}

				rotateDelta.subVectors( rotateEnd, rotateStart ).multiplyScalar( scope.rotateSpeed );
				const element = scope.domElement;
				rotateLeft( 2 * Math.PI * rotateDelta.x / element.clientHeight ); // yes, height

				rotateUp( 2 * Math.PI * rotateDelta.y / element.clientHeight );
				rotateStart.copy( rotateEnd );

			}

			function handleTouchMovePan( event ) {

				if ( event.touches.length == 1 ) {

					panEnd.set( event.touches[ 0 ].pageX, event.touches[ 0 ].pageY );

				} else {

					const x = 0.5 * ( event.touches[ 0 ].pageX + event.touches[ 1 ].pageX );
					const y = 0.5 * ( event.touches[ 0 ].pageY + event.touches[ 1 ].pageY );
					panEnd.set( x, y );

				}

				panDelta.subVectors( panEnd, panStart ).multiplyScalar( scope.panSpeed );
				pan( panDelta.x, panDelta.y );
				panStart.copy( panEnd );

			}

			function handleTouchMoveDolly( event ) {

				const dx = event.touches[ 0 ].pageX - event.touches[ 1 ].pageX;
				const dy = event.touches[ 0 ].pageY - event.touches[ 1 ].pageY;
				const distance = Math.sqrt( dx * dx + dy * dy );
				dollyEnd.set( 0, distance );
				dollyDelta.set( 0, Math.pow( dollyEnd.y / dollyStart.y, scope.zoomSpeed ) );
				dollyOut( dollyDelta.y );
				dollyStart.copy( dollyEnd );

			}

			function handleTouchMoveDollyPan( event ) {

				if ( scope.enableZoom ) handleTouchMoveDolly( event );
				if ( scope.enablePan ) handleTouchMovePan( event );

			}

			function handleTouchMoveDollyRotate( event ) {

				if ( scope.enableZoom ) handleTouchMoveDolly( event );
				if ( scope.enableRotate ) handleTouchMoveRotate( event );

			}

			function handleTouchEnd( ) { // no-op
			} //
			// event handlers - FSM: listen for events and reset state
			//


			function onPointerDown( event ) {

				if ( scope.enabled === false ) return;

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseDown( event );
						break;
        // TODO touch

				}

			}

			function onPointerMove( event ) {

				if ( scope.enabled === false ) return;

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseMove( event );
						break;
        // TODO touch

				}

			}

			function onPointerUp( event ) {

				switch ( event.pointerType ) {

					case 'mouse':
					case 'pen':
						onMouseUp( event );
						break;
        // TODO touch

				}

			}

			function onMouseDown( event ) {

				// Prevent the browser from scrolling.
				event.preventDefault(); // Manually set the focus since calling preventDefault above
				// prevents the browser from setting it automatically.

				scope.domElement.focus ? scope.domElement.focus() : window.focus();
				let mouseAction;

				switch ( event.button ) {

					case 0:
						mouseAction = scope.mouseButtons.LEFT;
						break;

					case 1:
						mouseAction = scope.mouseButtons.MIDDLE;
						break;

					case 2:
						mouseAction = scope.mouseButtons.RIGHT;
						break;

					default:
						mouseAction = - 1;

				}

				switch ( mouseAction ) {

					case THREE.MOUSE.DOLLY:
						if ( scope.enableZoom === false ) return;
						handleMouseDownDolly( event );
						state = STATE.DOLLY;
						break;

					case THREE.MOUSE.ROTATE:
						if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

							if ( scope.enablePan === false ) return;
							handleMouseDownPan( event );
							state = STATE.PAN;

						} else {

							if ( scope.enableRotate === false ) return;
							handleMouseDownRotate( event );
							state = STATE.ROTATE;

						}

						break;

					case THREE.MOUSE.PAN:
						if ( event.ctrlKey || event.metaKey || event.shiftKey ) {

							if ( scope.enableRotate === false ) return;
							handleMouseDownRotate( event );
							state = STATE.ROTATE;

						} else {

							if ( scope.enablePan === false ) return;
							handleMouseDownPan( event );
							state = STATE.PAN;

						}

						break;

					default:
						state = STATE.NONE;

				}

				if ( state !== STATE.NONE ) {

					scope.domElement.ownerDocument.addEventListener( 'pointermove', onPointerMove );
					scope.domElement.ownerDocument.addEventListener( 'pointerup', onPointerUp );
					scope.dispatchEvent( _startEvent );

				}

			}

			function onMouseMove( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault();

				switch ( state ) {

					case STATE.ROTATE:
						if ( scope.enableRotate === false ) return;
						handleMouseMoveRotate( event );
						break;

					case STATE.DOLLY:
						if ( scope.enableZoom === false ) return;
						handleMouseMoveDolly( event );
						break;

					case STATE.PAN:
						if ( scope.enablePan === false ) return;
						handleMouseMovePan( event );
						break;

				}

			}

			function onMouseUp( event ) {

				scope.domElement.ownerDocument.removeEventListener( 'pointermove', onPointerMove );
				scope.domElement.ownerDocument.removeEventListener( 'pointerup', onPointerUp );
				if ( scope.enabled === false ) return;
				handleMouseUp( event );
				scope.dispatchEvent( _endEvent );
				state = STATE.NONE;

			}

			function onMouseWheel( event ) {

				if ( scope.enabled === false || scope.enableZoom === false || state !== STATE.NONE && state !== STATE.ROTATE ) return;
				event.preventDefault();
				scope.dispatchEvent( _startEvent );
				handleMouseWheel( event );
				scope.dispatchEvent( _endEvent );

			}

			function onKeyDown( event ) {

				if ( scope.enabled === false || scope.enablePan === false ) return;
				handleKeyDown( event );

			}

			function onTouchStart( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault(); // prevent scrolling

				switch ( event.touches.length ) {

					case 1:
						switch ( scope.touches.ONE ) {

							case THREE.TOUCH.ROTATE:
								if ( scope.enableRotate === false ) return;
								handleTouchStartRotate( event );
								state = STATE.TOUCH_ROTATE;
								break;

							case THREE.TOUCH.PAN:
								if ( scope.enablePan === false ) return;
								handleTouchStartPan( event );
								state = STATE.TOUCH_PAN;
								break;

							default:
								state = STATE.NONE;

						}

						break;

					case 2:
						switch ( scope.touches.TWO ) {

							case THREE.TOUCH.DOLLY_PAN:
								if ( scope.enableZoom === false && scope.enablePan === false ) return;
								handleTouchStartDollyPan( event );
								state = STATE.TOUCH_DOLLY_PAN;
								break;

							case THREE.TOUCH.DOLLY_ROTATE:
								if ( scope.enableZoom === false && scope.enableRotate === false ) return;
								handleTouchStartDollyRotate( event );
								state = STATE.TOUCH_DOLLY_ROTATE;
								break;

							default:
								state = STATE.NONE;

						}

						break;

					default:
						state = STATE.NONE;

				}

				if ( state !== STATE.NONE ) {

					scope.dispatchEvent( _startEvent );

				}

			}

			function onTouchMove( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault(); // prevent scrolling

				switch ( state ) {

					case STATE.TOUCH_ROTATE:
						if ( scope.enableRotate === false ) return;
						handleTouchMoveRotate( event );
						scope.update();
						break;

					case STATE.TOUCH_PAN:
						if ( scope.enablePan === false ) return;
						handleTouchMovePan( event );
						scope.update();
						break;

					case STATE.TOUCH_DOLLY_PAN:
						if ( scope.enableZoom === false && scope.enablePan === false ) return;
						handleTouchMoveDollyPan( event );
						scope.update();
						break;

					case STATE.TOUCH_DOLLY_ROTATE:
						if ( scope.enableZoom === false && scope.enableRotate === false ) return;
						handleTouchMoveDollyRotate( event );
						scope.update();
						break;

					default:
						state = STATE.NONE;

				}

			}

			function onTouchEnd( event ) {

				if ( scope.enabled === false ) return;
				handleTouchEnd( event );
				scope.dispatchEvent( _endEvent );
				state = STATE.NONE;

			}

			function onContextMenu( event ) {

				if ( scope.enabled === false ) return;
				event.preventDefault();

			} //


			scope.domElement.addEventListener( 'contextmenu', onContextMenu );
			scope.domElement.addEventListener( 'pointerdown', onPointerDown );
			scope.domElement.addEventListener( 'wheel', onMouseWheel, {
				passive: false
			} );
			scope.domElement.addEventListener( 'touchstart', onTouchStart, {
				passive: false
			} );
			scope.domElement.addEventListener( 'touchend', onTouchEnd );
			scope.domElement.addEventListener( 'touchmove', onTouchMove, {
				passive: false
			} ); // force an update at start

			this.update();

		}

	} // This set of controls performs orbiting, dollying (zooming), and panning.
	// Unlike TrackballControls, it maintains the "up" direction object.up (+Y by default).
	// This is very similar to OrbitControls, another set of touch behavior
	//
	//    Orbit - right mouse, or left mouse + ctrl/meta/shiftKey / touch: two-finger rotate
	//    Zoom - middle mouse, or mousewheel / touch: two-finger spread or squish
	//    Pan - left mouse, or arrow keys / touch: one-finger move


	class MapControls extends OrbitControls {

		constructor( object, domElement ) {

			super( object, domElement );
			this.screenSpacePanning = false; // pan orthogonal to world-space direction camera.up

			this.mouseButtons.LEFT = THREE.MOUSE.PAN;
			this.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
			this.touches.ONE = THREE.TOUCH.PAN;
			this.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;

		}

	}

	THREE.MapControls = MapControls;
	THREE.OrbitControls = OrbitControls;

} )();

/* ===== lib/CopyShader ===== */
( function () {

	/**
 * Full-screen textured quad shader
 */
	var CopyShader = {
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'opacity': {
				value: 1.0
			}
		},
		vertexShader:
  /* glsl */
  `

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader:
  /* glsl */
  `

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			if ( ! ( dot( texel, vec4( 1.0 ) ) >= 0.0 && dot( texel, vec4( 1.0 ) ) < 60000.0 ) ) texel = vec4( 0.0, 0.0, 0.0, 1.0 );
			gl_FragColor = opacity * texel;

		}`
	};

	THREE.CopyShader = CopyShader;

} )();

/* ===== lib/LuminosityHighPassShader ===== */
( function () {

	/**
 * Luminosity
 * http://en.wikipedia.org/wiki/Luminosity
 */

	const LuminosityHighPassShader = {
		shaderID: 'luminosityHighPass',
		uniforms: {
			'tDiffuse': {
				value: null
			},
			'luminosityThreshold': {
				value: 1.0
			},
			'smoothWidth': {
				value: 1.0
			},
			'defaultColor': {
				value: new THREE.Color( 0x000000 )
			},
			'defaultOpacity': {
				value: 0.0
			}
		},
		vertexShader:
  /* glsl */
  `

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,
		fragmentShader:
  /* glsl */
  `

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			if ( ! ( dot( texel, vec4( 1.0 ) ) >= 0.0 && dot( texel, vec4( 1.0 ) ) < 60000.0 ) ) texel = vec4( 0.0, 0.0, 0.0, 1.0 );

			vec3 luma = vec3( 0.299, 0.587, 0.114 );

			float v = dot( texel.xyz, luma );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`
	};

	THREE.LuminosityHighPassShader = LuminosityHighPassShader;

} )();

/* ===== lib/Pass ===== */
( function () {

	class Pass {

		constructor() {

			// if set to true, the pass is processed by the composer
			this.enabled = true; // if set to true, the pass indicates to swap read and write buffer after rendering

			this.needsSwap = true; // if set to true, the pass clears its buffer before rendering

			this.clear = false; // if set to true, the result of the pass is rendered to screen. This is set automatically by EffectComposer.

			this.renderToScreen = false;

		}

		setSize( ) {}

		render( ) {

			console.error( 'THREE.Pass: .render() must be implemented in derived pass.' );

		}

	} // Helper for passes that need to fill the viewport with a single quad.


	const _camera = new THREE.OrthographicCamera( - 1, 1, 1, - 1, 0, 1 ); // https://github.com/mrdoob/three.js/pull/21358


	const _geometry = new THREE.BufferGeometry();

	_geometry.setAttribute( 'position', new THREE.Float32BufferAttribute( [ - 1, 3, 0, - 1, - 1, 0, 3, - 1, 0 ], 3 ) );

	_geometry.setAttribute( 'uv', new THREE.Float32BufferAttribute( [ 0, 2, 0, 0, 2, 0 ], 2 ) );

	class FullScreenQuad {

		constructor( material ) {

			this._mesh = new THREE.Mesh( _geometry, material );

		}

		dispose() {

			this._mesh.geometry.dispose();

		}

		render( renderer ) {

			renderer.render( this._mesh, _camera );

		}

		get material() {

			return this._mesh.material;

		}

		set material( value ) {

			this._mesh.material = value;

		}

	}

	THREE.FullScreenQuad = FullScreenQuad;
	THREE.Pass = Pass;

} )();

/* ===== lib/UnrealBloomPass ===== */
( function () {

	/**
 * UnrealBloomPass is inspired by the bloom pass of Unreal Engine. It creates a
 * mip map chain of bloom textures and blurs them with different radii. Because
 * of the weighted combination of mips, and because larger blurs are done on
 * higher mips, this effect provides good quality and performance.
 *
 * Reference:
 * - https://docs.unrealengine.com/latest/INT/Engine/Rendering/PostProcessEffects/Bloom/
 */

	class UnrealBloomPass extends THREE.Pass {

		constructor( resolution, strength, radius, threshold ) {

			super();
			this.strength = strength !== undefined ? strength : 1;
			this.radius = radius;
			this.threshold = threshold;
			this.resolution = resolution !== undefined ? new THREE.Vector2( resolution.x, resolution.y ) : new THREE.Vector2( 256, 256 ); // create color only once here, reuse it later inside the render function

			this.clearColor = new THREE.Color( 0, 0, 0 ); // render targets

			const pars = {
				minFilter: THREE.LinearFilter,
				magFilter: THREE.LinearFilter,
				format: THREE.RGBAFormat
			};
			this.renderTargetsHorizontal = [];
			this.renderTargetsVertical = [];
			this.nMips = 5;
			let resx = Math.round( this.resolution.x / 2 );
			let resy = Math.round( this.resolution.y / 2 );
			this.renderTargetBright = new THREE.WebGLRenderTarget( resx, resy, pars );
			this.renderTargetBright.texture.name = 'UnrealBloomPass.bright';
			this.renderTargetBright.texture.generateMipmaps = false;

			for ( let i = 0; i < this.nMips; i ++ ) {

				const renderTargetHorizonal = new THREE.WebGLRenderTarget( resx, resy, pars );
				renderTargetHorizonal.texture.name = 'UnrealBloomPass.h' + i;
				renderTargetHorizonal.texture.generateMipmaps = false;
				this.renderTargetsHorizontal.push( renderTargetHorizonal );
				const renderTargetVertical = new THREE.WebGLRenderTarget( resx, resy, pars );
				renderTargetVertical.texture.name = 'UnrealBloomPass.v' + i;
				renderTargetVertical.texture.generateMipmaps = false;
				this.renderTargetsVertical.push( renderTargetVertical );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			} // luminosity high pass material


			if ( THREE.LuminosityHighPassShader === undefined ) console.error( 'THREE.UnrealBloomPass relies on THREE.LuminosityHighPassShader' );
			const highPassShader = THREE.LuminosityHighPassShader;
			this.highPassUniforms = THREE.UniformsUtils.clone( highPassShader.uniforms );
			this.highPassUniforms[ 'luminosityThreshold' ].value = threshold;
			this.highPassUniforms[ 'smoothWidth' ].value = 0.01;
			this.materialHighPassFilter = new THREE.ShaderMaterial( {
				uniforms: this.highPassUniforms,
				vertexShader: highPassShader.vertexShader,
				fragmentShader: highPassShader.fragmentShader,
				defines: {}
			} ); // Gaussian Blur Materials

			this.separableBlurMaterials = [];
			const kernelSizeArray = [ 3, 5, 7, 9, 11 ];
			resx = Math.round( this.resolution.x / 2 );
			resy = Math.round( this.resolution.y / 2 );

			for ( let i = 0; i < this.nMips; i ++ ) {

				this.separableBlurMaterials.push( this.getSeperableBlurMaterial( kernelSizeArray[ i ] ) );
				this.separableBlurMaterials[ i ].uniforms[ 'texSize' ].value = new THREE.Vector2( resx, resy );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			} // Composite material


			this.compositeMaterial = this.getCompositeMaterial( this.nMips );
			this.compositeMaterial.uniforms[ 'blurTexture1' ].value = this.renderTargetsVertical[ 0 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture2' ].value = this.renderTargetsVertical[ 1 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture3' ].value = this.renderTargetsVertical[ 2 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture4' ].value = this.renderTargetsVertical[ 3 ].texture;
			this.compositeMaterial.uniforms[ 'blurTexture5' ].value = this.renderTargetsVertical[ 4 ].texture;
			this.compositeMaterial.uniforms[ 'bloomStrength' ].value = strength;
			this.compositeMaterial.uniforms[ 'bloomRadius' ].value = 0.1;
			this.compositeMaterial.needsUpdate = true;
			const bloomFactors = [ 1.0, 0.8, 0.6, 0.4, 0.2 ];
			this.compositeMaterial.uniforms[ 'bloomFactors' ].value = bloomFactors;
			this.bloomTintColors = [ new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ), new THREE.Vector3( 1, 1, 1 ) ];
			this.compositeMaterial.uniforms[ 'bloomTintColors' ].value = this.bloomTintColors; // copy material

			if ( THREE.CopyShader === undefined ) {

				console.error( 'THREE.UnrealBloomPass relies on THREE.CopyShader' );

			}

			const copyShader = THREE.CopyShader;
			this.copyUniforms = THREE.UniformsUtils.clone( copyShader.uniforms );
			this.copyUniforms[ 'opacity' ].value = 1.0;
			this.materialCopy = new THREE.ShaderMaterial( {
				uniforms: this.copyUniforms,
				vertexShader: copyShader.vertexShader,
				fragmentShader: copyShader.fragmentShader,
				blending: THREE.AdditiveBlending,
				depthTest: false,
				depthWrite: false,
				transparent: true
			} );
			this.enabled = true;
			this.needsSwap = false;
			this._oldClearColor = new THREE.Color();
			this.oldClearAlpha = 1;
			this.basic = new THREE.MeshBasicMaterial();
			this.fsQuad = new THREE.FullScreenQuad( null );

		}

		dispose() {

			for ( let i = 0; i < this.renderTargetsHorizontal.length; i ++ ) {

				this.renderTargetsHorizontal[ i ].dispose();

			}

			for ( let i = 0; i < this.renderTargetsVertical.length; i ++ ) {

				this.renderTargetsVertical[ i ].dispose();

			}

			this.renderTargetBright.dispose();

		}

		setSize( width, height ) {

			let resx = Math.round( width / 2 );
			let resy = Math.round( height / 2 );
			this.renderTargetBright.setSize( resx, resy );

			for ( let i = 0; i < this.nMips; i ++ ) {

				this.renderTargetsHorizontal[ i ].setSize( resx, resy );
				this.renderTargetsVertical[ i ].setSize( resx, resy );
				this.separableBlurMaterials[ i ].uniforms[ 'texSize' ].value = new THREE.Vector2( resx, resy );
				resx = Math.round( resx / 2 );
				resy = Math.round( resy / 2 );

			}

		}

		render( renderer, writeBuffer, readBuffer, deltaTime, maskActive ) {

			renderer.getClearColor( this._oldClearColor );
			this.oldClearAlpha = renderer.getClearAlpha();
			const oldAutoClear = renderer.autoClear;
			renderer.autoClear = false;
			renderer.setClearColor( this.clearColor, 0 );
			if ( maskActive ) renderer.state.buffers.stencil.setTest( false ); // Render input to screen

			if ( this.renderToScreen ) {

				this.fsQuad.material = this.basic;
				this.basic.map = readBuffer.texture;
				renderer.setRenderTarget( null );
				renderer.clear();
				this.fsQuad.render( renderer );

			} // 1. Extract Bright Areas


			this.highPassUniforms[ 'tDiffuse' ].value = readBuffer.texture;
			this.highPassUniforms[ 'luminosityThreshold' ].value = this.threshold;
			this.fsQuad.material = this.materialHighPassFilter;
			renderer.setRenderTarget( this.renderTargetBright );
			renderer.clear();
			this.fsQuad.render( renderer ); // 2. Blur All the mips progressively

			let inputRenderTarget = this.renderTargetBright;

			for ( let i = 0; i < this.nMips; i ++ ) {

				this.fsQuad.material = this.separableBlurMaterials[ i ];
				this.separableBlurMaterials[ i ].uniforms[ 'colorTexture' ].value = inputRenderTarget.texture;
				this.separableBlurMaterials[ i ].uniforms[ 'direction' ].value = UnrealBloomPass.BlurDirectionX;
				renderer.setRenderTarget( this.renderTargetsHorizontal[ i ] );
				renderer.clear();
				this.fsQuad.render( renderer );
				this.separableBlurMaterials[ i ].uniforms[ 'colorTexture' ].value = this.renderTargetsHorizontal[ i ].texture;
				this.separableBlurMaterials[ i ].uniforms[ 'direction' ].value = UnrealBloomPass.BlurDirectionY;
				renderer.setRenderTarget( this.renderTargetsVertical[ i ] );
				renderer.clear();
				this.fsQuad.render( renderer );
				inputRenderTarget = this.renderTargetsVertical[ i ];

			} // Composite All the mips


			this.fsQuad.material = this.compositeMaterial;
			this.compositeMaterial.uniforms[ 'bloomStrength' ].value = this.strength;
			this.compositeMaterial.uniforms[ 'bloomRadius' ].value = this.radius;
			this.compositeMaterial.uniforms[ 'bloomTintColors' ].value = this.bloomTintColors;
			renderer.setRenderTarget( this.renderTargetsHorizontal[ 0 ] );
			renderer.clear();
			this.fsQuad.render( renderer ); // Blend it additively over the input texture

			this.fsQuad.material = this.materialCopy;
			this.copyUniforms[ 'tDiffuse' ].value = this.renderTargetsHorizontal[ 0 ].texture;
			if ( maskActive ) renderer.state.buffers.stencil.setTest( true );

			if ( this.renderToScreen ) {

				renderer.setRenderTarget( null );
				this.fsQuad.render( renderer );

			} else {

				renderer.setRenderTarget( readBuffer );
				this.fsQuad.render( renderer );

			} // Restore renderer settings


			renderer.setClearColor( this._oldClearColor, this.oldClearAlpha );
			renderer.autoClear = oldAutoClear;

		}

		getSeperableBlurMaterial( kernelRadius ) {

			return new THREE.ShaderMaterial( {
				defines: {
					'KERNEL_RADIUS': kernelRadius,
					'SIGMA': kernelRadius
				},
				uniforms: {
					'colorTexture': {
						value: null
					},
					'texSize': {
						value: new THREE.Vector2( 0.5, 0.5 )
					},
					'direction': {
						value: new THREE.Vector2( 0.5, 0.5 )
					}
				},
				vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
				fragmentShader: `#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 texSize;
				uniform vec2 direction;

				float gaussianPdf(in float x, in float sigma) {
					return 0.39894 * exp( -0.5 * x * x/( sigma * sigma))/sigma;
				}
				void main() {
					vec2 invSize = 1.0 / texSize;
					float fSigma = float(SIGMA);
					float weightSum = gaussianPdf(0.0, fSigma);
					vec3 diffuseSum = texture2D( colorTexture, vUv).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianPdf(x, fSigma);
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`
			} );

		}

		getCompositeMaterial( nMips ) {

			return new THREE.ShaderMaterial( {
				defines: {
					'NUM_MIPS': nMips
				},
				uniforms: {
					'blurTexture1': {
						value: null
					},
					'blurTexture2': {
						value: null
					},
					'blurTexture3': {
						value: null
					},
					'blurTexture4': {
						value: null
					},
					'blurTexture5': {
						value: null
					},
					'dirtTexture': {
						value: null
					},
					'bloomStrength': {
						value: 1.0
					},
					'bloomFactors': {
						value: null
					},
					'bloomTintColors': {
						value: null
					},
					'bloomRadius': {
						value: 0.0
					}
				},
				vertexShader: `varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,
				fragmentShader: `varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform sampler2D dirtTexture;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`
			} );

		}

	}

	UnrealBloomPass.BlurDirectionX = new THREE.Vector2( 1.0, 0.0 );
	UnrealBloomPass.BlurDirectionY = new THREE.Vector2( 0.0, 1.0 );

	THREE.UnrealBloomPass = UnrealBloomPass;

} )();

/* ===== core/kit ===== */
/* Geometry, materials and SDF modelling toolkit. Every model in the lab is generated here at run time. */
(function () {
  const LAB = window.LAB = window.LAB || {};
  LAB.tabs = [];
  const T = THREE;
  const K = LAB.kit = {};
  /* r128 reads hex colours as linear light. Convert them from sRGB, as newer three.js versions do. */
  const rawHex = T.Color.prototype.setHex; T.Color.prototype.setHex = function (h) { return rawHex.call(this, h).convertSRGBToLinear(); };
  const clamp = K.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  K.rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const memo = {};
  K.once = (key, make) => memo[key] || (memo[key] = make());

  /* ---------- number formatting ---------- */
  const minus = s => String(s).replace(/-/g, '−');
  LAB.fmt = (v, d = 1) => { const s = v.toFixed(d); return minus(+s === 0 ? s.replace('-', '') : s); };
  LAB.dirText = v => Math.abs(v) < .005 ? 'at rest' : LAB.fmt(Math.abs(v)) + ' m/s ' + (v > 0 ? '→' : '←');

  /* ---------- textures ---------- */
  K.canvasTex = (w, h, draw, o = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    if (!o.data) t.encoding = T.sRGBEncoding;
    if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(o.repeat[0], o.repeat[1]); }
    t.anisotropy = 8;
    return t;
  };
  function speckle(g, w, h, base, spread, n, seed, max = 2) {
    const r = K.rng(seed);
    g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const v = clamp(base + (r() - .5) * spread, 0, 255) | 0, s = .5 + r() * max;
      g.fillStyle = `rgba(${v},${v},${v},.7)`; g.fillRect(r() * w, r() * h, s, s);
    }
  }
  const grain = (name, base, spread, rep, max) => K.once('tx' + name, () => K.canvasTex(256, 256, (g, w, h) => speckle(g, w, h, base, spread, 9000, 7, max), { data: true, repeat: [rep, rep] }));
  const woodTex = tone => K.canvasTex(512, 512, (g, w, h) => {
    const r = K.rng(5); g.fillStyle = tone[0]; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const y = r() * h, a = r() * .16; g.strokeStyle = (r() > .5 ? tone[1] : tone[2]); g.globalAlpha = a; g.lineWidth = .5 + r() * 2.5;
      g.beginPath(); const ph = r() * 6, am = 1 + r() * 4;
      for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 + ph) * am);
      g.stroke();
    }
    g.globalAlpha = 1;
  }, { repeat: [1, 1] });

  /* ---------- materials (cached, shared between scenes) ---------- */
  const std = o => new T.MeshStandardMaterial(o), phy = o => new T.MeshPhysicalMaterial(o);
  const M = K.mat = {
    paint: c => K.once('paint' + c, () => phy({ color: c, metalness: .25, roughness: .38, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .75 })),
    satin: c => K.once('satin' + c, () => std({ color: c, roughness: .55, metalness: .05 })),
    matte: c => K.once('matte' + c, () => std({ color: c, roughness: .92 })),
    cloth: c => K.once('cloth' + c, () => std({ color: c, roughness: .95, bumpMap: grain('cloth', 128, 120, 9, 1.4), bumpScale: .0015 })),
    skin: c => K.once('skin' + c, () => phy({ color: c, roughness: .55, clearcoat: .12, clearcoatRoughness: .6 })),
    metal: (c = 0xb9c0c6, r = .28) => K.once('metal' + c + r, () => std({ color: c, metalness: 1, roughness: r })),
    rubber: () => K.once('rubber', () => std({ color: 0x15171a, roughness: .82 })),
    dark: () => K.once('dark', () => std({ color: 0x101316, roughness: .6, metalness: .2 })),
    glow: (c, i = 1) => K.once('glow' + c + i, () => std({ color: 0x000000, emissive: c, emissiveIntensity: i, roughness: .6 })),
    glass: (c = 0xcfe6ee, op = .16) => K.once('glass' + c + op, () => phy({ color: c, roughness: .03, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: op, depthWrite: false, envMapIntensity: 1.6 })),
    asphalt: () => K.once('asphalt', () => std({ color: 0x3a3e43, roughness: .96, bumpMap: grain('asph', 128, 190, 1.2, 2.4), bumpScale: .006 })),
    concrete: (c = 0x8b8d8c) => K.once('conc' + c, () => std({ color: c, roughness: .9, bumpMap: grain('conc', 128, 90, .8, 3), bumpScale: .004 })),
    grass: () => K.once('grass', () => std({ color: 0x3c5a37, roughness: 1, bumpMap: grain('grass', 110, 255, 1.6, 4), bumpScale: .02 })),
    wood: () => K.once('wood', () => phy({ map: woodTex(['#6a4529', '#3b2413', '#9a6b42']), roughness: .5, clearcoat: .35, clearcoatRoughness: .3 })),
    bark: () => K.once('bark', () => std({ color: 0x5a4636, roughness: 1, bumpMap: grain('bark', 110, 255, 3, 5), bumpScale: .02 })),
    leaf: () => K.once('leaf', () => std({ vertexColors: true, roughness: .75, side: T.DoubleSide }))
  };

  /* ---------- geometry ---------- */
  function metricUV(g) { // planar UVs in metres, so textures keep one scale on every object
    const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (ay >= ax && ay >= az) { uv[2 * i] = x; uv[2 * i + 1] = z; } else if (az >= ax) { uv[2 * i] = x; uv[2 * i + 1] = y; } else { uv[2 * i] = z; uv[2 * i + 1] = y; }
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return g;
  }
  K.metricUV = metricUV;
  K.rbox = (w, h, d, r = .02, s = 2) => {
    const n = s * 2 + 1, g = new T.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed(), half = .5 / n;
    r = Math.min(r, w / 2, h / 2, d / 2);
    const bx = [w / 2 - r, h / 2 - r, d / 2 - r], p = g.attributes.position.array, nr = g.attributes.normal.array, v = new T.Vector3();
    for (let i = 0; i < p.length; i += 3) {
      const s3 = [Math.sign(p[i]), Math.sign(p[i + 1]), Math.sign(p[i + 2])];
      v.set(p[i] - s3[0] * half, p[i + 1] - s3[1] * half, p[i + 2] - s3[2] * half).normalize();
      for (let k = 0; k < 3; k++) { const c = v.getComponent(k); p[i + k] = bx[k] * s3[k] + c * r; nr[i + k] = c; }
    }
    return metricUV(g);
  };
  K.box = (w, h, d) => metricUV(new T.BoxGeometry(w, h, d));
  K.cyl = (r1, r2, h, s = 32) => new T.CylinderGeometry(r1, r2, h, s);
  K.lathe = (pts, s = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s);
  K.tube = (pts, r, seg = 40, rs = 10, closed = false, ten = .2) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed, 'catmullrom', ten), seg, r, rs, closed);
  K.extrude = (pts, depth, bevel = .01) => {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
    g.translate(0, 0, -depth / 2 + bevel); return metricUV(g);
  };
  K.mesh = (g, m, pos, rot, shadow = true) => {
    const o = new T.Mesh(g, m);
    if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot);
    o.castShadow = shadow; o.receiveShadow = true; return o;
  };

  /* Static parts are merged per material to keep draw calls low. */
  K.Batch = class {
    constructor() { this.m = new Map(); }
    add(g, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], noShadow) {
      const mx = new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scale));
      const key = mat.uuid + (noShadow ? 'n' : '');
      if (!this.m.has(key)) this.m.set(key, { mat, noShadow, list: [] });
      let q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(mx); this.m.get(key).list.push(q); return this;
    }
    build(parent) {
      for (const { mat, noShadow, list } of this.m.values()) {
        const out = new T.BufferGeometry();
        for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]].concat(mat.vertexColors ? [['color', 3]] : [])) {
          const len = list.reduce((s, g) => s + g.attributes.position.count * n, 0), arr = new Float32Array(len); let o = 0;
          for (const g of list) { if (g.attributes[a]) arr.set(g.attributes[a].array, o); o += g.attributes.position.count * n; }
          out.setAttribute(a, new T.BufferAttribute(arr, n));
        }
        parent.add(K.mesh(out, mat, null, null, !noShadow && !mat.transparent));
      }
      return parent;
    }
  };

  /* ---------- signed distance fields, meshed with surface nets ---------- */
  const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const S = LAB.sdf = {
    smin: (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
    smax: (a, b, k) => -S.smin(-a, -b, k),
    ell: (x, y, z, cx, cy, cz, rx, ry, rz) => {
      x -= cx; y -= cy; z -= cz; const k0 = len3(x / rx, y / ry, z / rz), k1 = len3(x / rx / rx, y / ry / ry, z / rz / rz);
      return k1 < 1e-6 ? -Math.min(rx, ry, rz) : k0 * (k0 - 1) / k1;
    },
    cap: (x, y, z, a, b, r1, r2 = r1) => {
      const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
      const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
      return len3(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h);
    },
    box: (x, y, z, cx, cy, cz, hx, hy, hz, r = 0) => {
      const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, qz = Math.abs(z - cz) - hz + r;
      return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
    },
    poly: v => (x, y) => { // signed distance to a polygon
      let d = Infinity, s = 1;
      for (let i = 0, n = v.length, j = n - 1; i < n; j = i++) {
        const ex = v[j][0] - v[i][0], ey = v[j][1] - v[i][1], wx = x - v[i][0], wy = y - v[i][1];
        const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), bx = wx - ex * t, by = wy - ey * t;
        d = Math.min(d, bx * bx + by * by);
        const a = y >= v[i][1], b = y < v[j][1], c = ex * wy > ey * wx;
        if ((a && b && c) || (!a && !b && !c)) s = -s;
      }
      return s * Math.sqrt(d);
    },
    mesh(f, lo, hi, h) {
      const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = N, B = 6;
      const val = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k);
      const R = B * h * Math.sqrt(3) / 2 * 1.5 + h;
      for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
        const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), far = Math.abs(c) > R;
        for (let c3 = k; c3 < Math.min(k + B, nz); c3++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++)
          val[id(a, b, c3)] = far ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c3 * h);
      }
      const pos = [], nor = [], idx = [], vmap = new Int32Array(val.length).fill(-1), e = h * .3;
      for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        let mask = 0; const v = [];
        for (let c = 0; c < 8; c++) { const q = val[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(q); if (q < 0) mask |= 1 << c; }
        if (!mask || mask === 255) continue;
        let x = 0, y = 0, z = 0, n = 0;
        for (let c = 0; c < 8; c++) for (let b = 1; b < 8; b <<= 1) {
          if (c & b) continue; const o = c | b; if ((v[c] < 0) === (v[o] < 0)) continue;
          const t = v[c] / (v[c] - v[o]); x += (c & 1) + (b === 1 ? t : 0); y += (c >> 1 & 1) + (b === 2 ? t : 0); z += (c >> 2) + (b === 4 ? t : 0); n++;
        }
        let px = lo[0] + (i + x / n) * h, py = lo[1] + (j + y / n) * h, pz = lo[2] + (k + z / n) * h, gx, gy, gz;
        for (let it = 0; it < 2; it++) {
          gx = f(px + e, py, pz) - f(px - e, py, pz); gy = f(px, py + e, pz) - f(px, py - e, pz); gz = f(px, py, pz + e) - f(px, py, pz - e);
          const l = len3(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
          if (it) break; const d = clamp(f(px, py, pz), -h * .5, h * .5); px -= gx * d; py -= gy * d; pz -= gz * d;
        }
        vmap[id(i, j, k)] = pos.length / 3; pos.push(px, py, pz); nor.push(gx, gy, gz);
      }
      const st = [1, nx, nx * ny];
      for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const o = id(i, j, k), s0 = val[o] < 0;
        for (let a = 0; a < 3; a++) {
          if (s0 === (val[o + st[a]] < 0)) continue;
          const u = st[(a + 1) % 3], w = st[(a + 2) % 3], q = [vmap[o], vmap[o - u], vmap[o - u - w], vmap[o - w]];
          if (q.some(t => t < 0)) continue;
          if (s0) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      return metricUV(g);
    }
  };

  /* ---------- teaching glyphs ---------- */
  K.AMBER = 0xdc143c; K.CYAN = 0x1f74d6; K.WHITE = 0xe9eef0;
  /* Velocity arrow along ±x. Length is proportional to the speed it shows. */
  K.arrow = (color, r = .05) => {
    const g = new T.Group(), m = std({ color, emissive: color, emissiveIntensity: .55, roughness: .4 });
    const s = K.mesh(new T.CylinderGeometry(r, r, 1, 16), m, null, [0, 0, -Math.PI / 2], false), c = K.mesh(new T.ConeGeometry(r * 2.6, r * 6, 24), m, null, [0, 0, -Math.PI / 2], false);
    g.add(s, c);
    g.setLen = L => { const a = Math.abs(L), hd = r * 6; g.visible = a > .02; if (!g.visible) return; const k = Math.min(1, a / (hd * 1.4)); const sh = Math.max(a - hd * k, .001); s.scale.set(k, sh, k); s.position.x = sh / 2; c.scale.setScalar(k); c.position.x = sh + hd * k / 2; g.rotation.y = L < 0 ? Math.PI : 0; };
    g.setLen(1); return g;
  };
  /* Dimension line between two x-positions. */
  K.dim = (color, r = .025, tick = .22) => {
    const g = new T.Group(), m = std({ color, emissive: color, emissiveIntensity: .6, roughness: .4 });
    const s = K.mesh(new T.CylinderGeometry(r, r, 1, 10), m, null, [0, 0, Math.PI / 2], false), a = K.mesh(K.box(r * 1.6, tick, r * 1.6), m, null, null, false), b = a.clone(), c = K.mesh(new T.ConeGeometry(r * 3, r * 8, 16), m, null, null, false);
    g.add(s, a, b, c);
    g.set = (x0, x1) => { const L = Math.abs(x1 - x0), sg = Math.sign(x1 - x0) || 1; s.scale.y = Math.max(L, .001); s.position.x = (x0 + x1) / 2; a.position.x = x0; b.position.x = x1; c.visible = L > r * 12; c.position.x = x1 - sg * r * 4; c.rotation.z = -sg * Math.PI / 2; };
    return g;
  };
  const tilt = (g, h) => { g.translate(0, h / 2, 0); g.rotateX(-.75); return g; }; // leans back so the numbers face the viewer
  /* Metre scale strip. o.zero moves the zero mark away from the middle. */
  K.scale = (half, css, o = {}) => {
    const u = o.unit || 1, dec = o.dec || 0, every = o.every || 2, px = Math.min(110, 4096 / (2 * half)), w = Math.round(2 * half * px), ht = o.h || .5, H = Math.round(ht / u * px);
    const tx = K.canvasTex(w, H, g => {
      g.fillStyle = css; g.fillRect(0, 0, w, H); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, Math.max(2, H * .04));
      g.font = `600 ${H * .5}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      for (let i = -half; i <= half; i++) { const x = (i + half) * px, big = i % every === 0; g.fillRect(x - 1, 0, i === 0 ? 4 : 2, H * (big ? .36 : .2)); if (big && Math.abs(i) < half) { const v = i - (o.zero || 0); g.fillText((v < 0 ? '−' : '') + (Math.abs(v) * u).toFixed(dec), x, H * .9); } }
    });
    const m = K.mesh(tilt(new T.PlaneGeometry(2 * half * u, ht), ht), std({ map: tx, color: 0xa8a8a8, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .12, roughness: .8 }), null, null, false);
    return m;
  };
})();

/* ===== core/engine ===== */
/* One renderer for all tabs: scene pass (one or two frames of reference), bloom, ACES tone mapping. */
(function () {
  const T = THREE, K = LAB.kit, E = LAB.engine = { dirty: true, adaptive: true, stats: {} };
  let ldr, fxaa, mirCam, mirRT, barH = 0, lvl = 0, R, cam, ctl, rt, bloom, quad, canvas, box, overlay, sim = null, W = 1, H = 1, pr = 1, bloomOn = true, envRT, zoomTo = null, flying = null, moved = false;
  /* Polished floor: the scene is drawn once more from below the floor and mixed into the floor material. */
  E.mirror = { tex: { value: null }, mat: { value: new T.Matrix4() }, on: { value: 1 } };
  E.polished = (m, k = .5) => { m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { mTex: E.mirror.tex, mMat: E.mirror.mat, mOn: E.mirror.on, mK: { value: k } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mMat;varying vec4 vMir;varying vec3 vMp;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mw=modelMatrix*vec4(transformed,1.);vMp=mw.xyz;vMir=mMat*mw;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D mTex;uniform float mOn,mK;varying vec4 vMir;varying vec3 vMp;').replace('#include <dithering_fragment>', `if(mOn>.5){vec2 q=vMir.xy/vMir.w;vec3 r=vec3(0.);float w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float g=exp(-float(i*i+j*j)*.3);r+=min(texture2D(mTex,q+vec2(float(i)*.0016,float(j)*.0034)).rgb,vec3(3.))*g;w+=g;}
      vec3 V=normalize(cameraPosition-vMp);float f=.22+.78*pow(1.-clamp(V.y,0.,1.),3.);gl_FragColor.rgb+=r/w*f*mK;}\n#include <dithering_fragment>`);
  }; return m; };
  function drawMirror() {
    const y = sim.mirror.y, t = ctl.target, c = cam.position; mirCam.fov = cam.fov * 1.12; mirCam.aspect = cam.aspect; mirCam.near = cam.near; mirCam.far = cam.far; mirCam.updateProjectionMatrix();
    mirCam.position.set(c.x, 2 * y - c.y, c.z); mirCam.up.set(0, 1, 0).applyQuaternion(cam.quaternion); mirCam.up.y *= -1; mirCam.lookAt(t.x, 2 * y - t.y, t.z); mirCam.updateMatrixWorld();
    E.mirror.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
    const h = sim.mirror.hide.filter(o => o.visible); h.forEach(o => { o.visible = false; }); R.setRenderTarget(mirRT); R.clear(); R.render(sim.scene, mirCam); h.forEach(o => { o.visible = true; });
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = new T.Vector3();

  function envScene() { // light panels of the laboratory, used only for reflections
    const s = new T.Scene(), add = (c, i, w, h, p) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){gl_FragColor=vec4(mix(vec3(.022,.03,.042),vec3(.12,.16,.21),smoothstep(-.3,1.,p.y)),1.);\n#include <encodings_fragment>\n}' })));
    add(0xffffff, 9, 9, 3, [4, 11, 6]); add(0xe6f4ff, 7, 12, 1.2, [-3, 12, -2]); add(0x9fdcff, 5, 1, 9, [-13, 4, 3]); add(0x9fdcff, 4, 1, 9, [13, 4, -2]); add(0xd6e8f5, 1.2, 12, 2, [0, 1.5, -13]); add(0xcfe8ff, 3, 1.2, 8, [9, 5, 11]);
    return s;
  }
  /* Reflections of the room lights. Drawn again if the browser takes the graphics context away and gives it back. */
  const stages = new Set(), lit = () => { const pm = new T.PMREMGenerator(R), es = envScene(); envRT = pm.fromScene(es, .03); pm.dispose(); es.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); stages.forEach(s => { s.environment = envRT.texture; }); };
  E.init = (cv, stage, ov) => {
    canvas = cv; box = stage; overlay = ov;
    R = E.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    R.setClearColor(0, 0); R.toneMapping = T.NoToneMapping; R.outputEncoding = T.LinearEncoding;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
    pr = Math.min(devicePixelRatio || 1, 1.5);
    lit();
    cam = E.camera = new T.PerspectiveCamera(28, 1, .1, 400);
    ctl = E.controls = new T.OrbitControls(cam, canvas);
    ctl.enableDamping = true; ctl.dampingFactor = .09; ctl.rotateSpeed = .6; ctl.panSpeed = .7; ctl.zoomSpeed = .7;
    ctl.addEventListener('start', () => { moved = true; zoomTo = null; flying = null; });
    ctl.addEventListener('change', () => { E.dirty = true; });
    const two = R.capabilities.isWebGL2;
    rt = new (two ? T.WebGLMultisampleRenderTarget : T.WebGLRenderTarget)(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat });
    mirCam = new T.PerspectiveCamera(); mirRT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); E.mirror.tex.value = mirRT.texture;
    bloom = new T.UnrealBloomPass(new T.Vector2(64, 64), .22, .5, 1.3);
    [bloom.renderTargetBright].concat(bloom.renderTargetsHorizontal, bloom.renderTargetsVertical).forEach(t => { t.texture.type = T.HalfFloatType; });
    Object.assign(bloom.materialCopy, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); // glow must not hide the backdrop
    quad = new T.FullScreenQuad(new T.ShaderMaterial({
      uniforms: { t: { value: rt.texture }, exposure: { value: 1.08 }, split: { value: 0 } }, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float exposure,split;
        vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
        vec3 aces(vec3 c){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*fit(A*(c*exposure/.6)),0.,1.);}
        void main(){vec4 s=texture2D(t,u);float a=clamp(s.a,0.,1.);vec3 c=aces(s.rgb/max(a,.002));vec2 q=u;if(split>.5)q.y=fract((1.-q.y)*split);q-=.5;
        c=mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));
        vec3 bg=mix(vec3(1.),vec3(.933,.953,.976),clamp((length(vec2(q.x,q.y+(split>.5?0.:.0)))*1.42-.05)/.95,0.,1.));c=mix(bg,c,a);
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`
    }));
    ldr = new T.WebGLRenderTarget(4, 4, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); // edge smoothing after tone mapping
    fxaa = new T.FullScreenQuad(new T.ShaderMaterial({ uniforms: { t: { value: ldr.texture }, p: { value: new T.Vector2() } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform vec2 p;const vec3 L=vec3(.299,.587,.114);
        void main(){vec3 m=texture2D(t,u).rgb;float a=dot(texture2D(t,u+vec2(-1.,-1.)*p).rgb,L),b=dot(texture2D(t,u+vec2(1.,-1.)*p).rgb,L),c=dot(texture2D(t,u+vec2(-1.,1.)*p).rgb,L),d=dot(texture2D(t,u+vec2(1.,1.)*p).rgb,L),e=dot(m,L);
        float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.06,hi*.16)){gl_FragColor=vec4(m,1.);return;}vec2 q=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);q=clamp(q/(min(abs(q.x),abs(q.y))+r),-8.,8.)*p;
        vec3 A=.5*(texture2D(t,u+q*(-.16667)).rgb+texture2D(t,u+q*.16667).rgb),B=A*.5+.25*(texture2D(t,u-q*.5).rgb+texture2D(t,u+q*.5).rgb);float l=dot(B,L);gl_FragColor=vec4(mix(m,l<lo||l>hi?A:B,.8),1.);}` }));
    new ResizeObserver(() => E.resize()).observe(box);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.lost = true; document.body.classList.add('gl-lost'); });
    canvas.addEventListener('webglcontextrestored', () => { E.lost = false; document.body.classList.remove('gl-lost'); lit(); if (sim) { E.resize(); E.render(); } });
    E.resize();
  };
  /* A scene with the shared studio light rig. span = width in metres that shadows must cover. */
  E.stage = (span, o = {}) => {
    const s = new T.Scene(); s.environment = envRT.texture; stages.add(s); s.background = o.space ? new T.Color(0x01040c) : new T.Color(0x060b14);
    if (!o.space) {
      s.add(new T.HemisphereLight(0xb9d6ee, 0x1c232c, .3));
      const k = new T.DirectionalLight(0xfff4e6, 1.2), L = span; k.position.set(-L * .32, L * .95, L * .5); k.castShadow = true;
      k.shadow.mapSize.set(2048, 2048); const c = k.shadow.camera; c.left = -L * .62; c.right = L * .62; c.top = L * .45; c.bottom = -L * .45; c.near = L * .1; c.far = L * 2.2; k.shadow.bias = -.0004; k.shadow.normalBias = L * .0012; k.shadow.radius = 4;
      const r = new T.DirectionalLight(0x59b4ff, .95); r.position.set(L * .5, L * .4, -L * .7); s.add(k, r);
    }
    const root = new T.Group(); s.add(root); return { scene: s, root };
  };
  const plain = s => s.scene.traverse(o => { if (o.isDirectionalLight) o.castShadow = false; });
  E.setSim = s => { sim = s; if (s && lvl > 2) plain(s); overlay.textContent = ''; moved = false; if (s) { s.labels.forEach(l => { l.els = null; }); E.home(true); } E.dirty = true; };
  const insets = () => H < 420 ? [42, 44] : [40, 48];
  function homePose() {
    const c = sim.cam, n = sim.views ? sim.views.length : 1, h = n > 1 ? (H - barH) / n : H, [a, b] = n > 1 ? [8, 4] : insets(), asp = W / h, tv = Math.tan(cam.fov * Math.PI / 360);
    const narrow = K.clamp((1.25 - W / H) / .6, 0, 1), w = K.lerp(c.w, c.wNarrow || c.w, narrow);
    const d = Math.max(w / 2 / (tv * asp), c.h / 2 / (tv * (h - a - b) / h));
    const t = new T.Vector3(...c.target), dir = new T.Vector3(...c.dir).normalize(), eye = new T.PerspectiveCamera(cam.fov, asp, .01, 400), v = new T.Vector3(), B = []; let D = d; sim.scene.updateMatrixWorld(true); sim.scene.traverseVisible(o => { if (o.userData.board) B.push(o); }); for (let i = 0; i < 6 && B.length; i++) { eye.position.copy(dir).multiplyScalar(D).add(t); eye.lookAt(t); eye.updateMatrixWorld(true); let r = 0, l = 0; for (const o of B) for (const x of [-1, 1]) for (const y of [-1, 1]) { const q = v.set(x * o.userData.board[0], y * o.userData.board[1], 0).applyMatrix4(o.matrixWorld).project(eye).x; if (Math.abs(q) < 1.7) { r = Math.max(r, q - .98); l = Math.max(l, -q - .98); } } if (r + l < .003) break; t.x += (r - l) / 2 * D * tv * asp; D *= 1 + (r + l) / 2; } return { t, p: dir.multiplyScalar(D).add(t), d: D };
  }
  E.home = now => {
    if (!sim) return; const q = homePose(); moved = false; zoomTo = null;
    ctl.minDistance = q.d * (sim.cam.min || .3); ctl.maxDistance = q.d * (sim.cam.max || 1.6); ctl.maxPolarAngle = sim.cam.maxPolar || 1.48; ctl.minPolarAngle = .12;
    cam.near = q.d * .02; cam.far = Math.max(q.d * 12, 90); cam.updateProjectionMatrix();
    if (now || reduced()) { ctl.target.copy(q.t); cam.position.copy(q.p); ctl.update(); flying = null; } else flying = { u: 0, p0: cam.position.clone(), t0: ctl.target.clone(), ...q };
    E.dirty = true;
  };
  E.zoom = k => { moved = true; flying = null; const d = cam.position.distanceTo(ctl.target); zoomTo = K.clamp((zoomTo || d) * k, ctl.minDistance, ctl.maxDistance); E.dirty = true; };
  E.orbit = (da, dp) => { moved = true; flying = null; const o = cam.position.clone().sub(ctl.target), s = new T.Spherical().setFromVector3(o); s.theta += da; s.phi = K.clamp(s.phi + dp, ctl.minPolarAngle, ctl.maxPolarAngle); cam.position.copy(ctl.target).add(o.setFromSpherical(s)); E.dirty = true; };
  E.resize = () => {
    if (!R) return; const r = box.getBoundingClientRect(); W = Math.max(2, Math.round(r.width)); H = Math.max(2, Math.round(r.height)); 
    R.setPixelRatio(pr); R.setSize(W, H, false); const w = Math.round(W * pr), h = Math.round(H * pr); rt.setSize(w, h); bloom.setSize(w >> 1, h >> 1); ldr.setSize(w, h); fxaa.material.uniforms.p.value.set(1 / w, 1 / h); mirRT.setSize(w >> 1, h >> 1);
    if (sim && !moved) E.home(true); E.dirty = true; if (sim) E.render(); // a resized canvas is empty until it is drawn again
  };
  E.cameraTick = dt => {
    if (flying) { flying.u = Math.min(1, flying.u + dt / .6); const k = K.smooth(flying.u); cam.position.lerpVectors(flying.p0, flying.p, k); ctl.target.lerpVectors(flying.t0, flying.t, k); if (flying.u >= 1) flying = null; E.dirty = true; }
    if (zoomTo) { const o = cam.position.clone().sub(ctl.target), d = o.length(), n = reduced() ? zoomTo : d + (zoomTo - d) * Math.min(1, dt * 9); cam.position.copy(ctl.target).add(o.setLength(n)); if (Math.abs(n - zoomTo) < zoomTo * .002) zoomTo = null; E.dirty = true; }
    if (sim) { const p = sim.cam.pan || sim.cam.w * .3, c = sim.cam.target, t = ctl.target, ox = t.x, oy = t.y, oz = t.z; t.set(K.clamp(ox, c[0] - p, c[0] + p), K.clamp(oy, Math.max(c[1] - p * .3, sim.cam.floor || -9), c[1] + p * .5), K.clamp(oz, c[2] - p * .5, c[2] + p * .5)); cam.position.x += t.x - ox; cam.position.y += t.y - oy; cam.position.z += t.z - oz; }
    ctl.enableDamping = !flying; ctl.update(); // no leftover spin while the view returns home
  };
  E.render = () => {
    if (!sim || E.lost) return; const n = sim.views ? sim.views.length : 1, w = rt.width, h = rt.height; R.info.reset();
    const Hs = n > 1 ? H - barH : H; // split views stop above the control bar
    cam.aspect = W / (Hs / n);
    if (n === 1) { const [a, b] = insets(); cam.setViewOffset(W, H, 0, (b - a) / 2, W, H); } else cam.clearViewOffset();
    cam.near = cam.position.distanceTo(ctl.target) * .18; /* render targets hold 16-bit depth: a near plane further out stops thin layers flickering */ cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (sim.cull) sim.cull(cam.position); const mir = sim.mirror && lvl < 1; E.mirror.on.value = mir ? 1 : 0; R.shadowMap.autoUpdate = true; if (mir) { drawMirror(); R.shadowMap.autoUpdate = false; } R.setRenderTarget(rt); rt.scissorTest = false; R.clear();
    const hh = Math.floor(h * Hs / H / n), auto = R.autoClear; R.autoClear = n === 1;
    for (let i = 0; i < n; i++) {
      if (n > 1) { rt.viewport.set(0, h - hh * (i + 1), w, hh); rt.scissor.copy(rt.viewport); rt.scissorTest = true; } else rt.viewport.set(0, 0, w, h);
      R.setRenderTarget(rt);
      if (sim.view) sim.view(i);
      if (n > 1) R.clear();
      R.render(sim.scene, cam); layoutLabels(i, n, Hs);
    }
    rt.scissorTest = false; rt.viewport.set(0, 0, w, h); R.autoClear = false;
    if (bloomOn) bloom.render(R, null, rt, 0, false);
    R.autoClear = auto; quad.material.uniforms.t.value = rt.texture; quad.material.uniforms.split.value = n > 1 ? H / hh * pr : 0;
    R.setRenderTarget(ldr); quad.render(R); R.setRenderTarget(null); fxaa.render(R);
    E.stats.calls = R.info.render.calls; E.stats.tris = R.info.render.triangles; E.dirty = false;
  };
  /* Labels are DOM text so they stay sharp; they are pushed apart when they would overlap. */
  function layoutLabels(view, n, Hs) {
    const h = Hs / n, y0 = h * view, act = [];
    for (const l of sim.labels) {
      if (!l.els) l.els = [];
      let e = l.els[view];
      if (!e) { e = l.els[view] = document.createElement('div'); e.className = 'lb ' + (l.cls || ''); e.innerHTML = '<b></b><i></i>'; overlay.appendChild(e); e._t = null; }
      const txt = typeof l.text === 'function' ? l.text(view) : l.text; let show = !!txt && (!l.show || l.show(view));
      if (show) { l.at(v, view); v.project(cam); show = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.0; }
      if (e._s !== show) { e.style.display = show ? '' : 'none'; e._s = show; }
      if (!show) continue;
      if (e._t !== txt) { e.firstChild.textContent = txt; e._t = txt; e._w = e.offsetWidth; e._h = e.firstChild.offsetHeight; }
      const x = (v.x * .5 + .5) * W, y = (-v.y * .5 + .5) * h; act.push({ e, x, y, w: e._w, h: e._h, pr: l.pr || 0, lift: l.lift === undefined ? 12 : l.lift });
    }
    act.sort((a, b) => b.pr - a.pr || b.y - a.y); const put = [], OB = (E.obs = E.obs || ['.caption', '.note', '.view-tools'].map(c => box.querySelector(c))).map(e => ({ l: e.offsetLeft - 5, r: e.offsetLeft + e.offsetWidth + 5, t: e.offsetTop - 5, b: e.offsetTop + e.offsetHeight + 6 })), meet = (o, a, cx) => o.r > o.l + 11 && cx - a.w / 2 < o.r && cx + a.w / 2 > o.l;
    for (const a of act) {
      const cx = K.clamp(a.x, a.w / 2 + 6, W - a.w / 2 - 6); let ty = a.y - a.lift - a.h, tries = 0, hit;
      const min = meet(OB[0], a, cx) ? OB[0].b : 10; ty = Math.min(ty, H - 8 - a.h); for (const o of OB.slice(1)) if (meet(o, a, cx) && ty + a.h > o.t) ty = Math.min(ty, o.t - a.h);
      do { hit = put.find(p => Math.abs(p.cx - cx) < (p.w + a.w) / 2 + 4 && ty < p.ty + p.h + 3 && ty + a.h + 3 > p.ty); if (hit) ty = hit.ty - a.h - 4; } while (hit && ++tries < 12);
      if (ty < min) { ty = min; if (put.some(p => Math.abs(p.cx - cx) < (p.w + a.w) / 2 + 4 && ty < p.ty + p.h + 3 && ty + a.h + 3 > p.ty)) { a.e.style.display = 'none'; a.e._s = false; continue; } } // no room: the more important label stays
      put.push({ cx, w: a.w, h: a.h, ty });
      a.e.style.transform = `translate(${(cx - a.w / 2).toFixed(1)}px,${(y0 + ty).toFixed(1)}px)`;
      const L = a.y - ty - a.h, i = a.e.lastChild; i.style.height = Math.max(0, L).toFixed(0) + 'px'; i.style.left = K.clamp(a.x - cx + a.w / 2, 4, a.w - 4).toFixed(0) + 'px';
    }
  }
  /* Step quality down on slow devices instead of dropping frames. */
  let acc = 0, cnt = 0;
  E.tune = ms => { if (!E.adaptive) return; acc += ms; if (++cnt < 45) return; const a = acc / cnt; acc = cnt = 0; if (a > 34 && lvl < 3) { lvl++; if (lvl === 1) { pr = Math.min(pr, 1); E.dirty = true; E.resize(); } if (lvl === 2) bloomOn = false; if (lvl === 3) { pr = .75; plain(sim); E.resize(); } } E.stats.level = lvl; };
  E.disposeSim = s => { stages.delete(s.scene); s.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k] && m[k].isTexture && k !== 'envMap') m[k].dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } }); };
})();

/* ===== models/tools ===== */
/* Lofted hulls, aerofoils, trusses, clipping and scrolling for the moving-ground scenes, and the timing helper. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  K.ACC = 0xdc143c; K.VEL = 0x1f74d6;
  /* Skin through a list of rings (arrays of [x, y, z] with equal length). Faces are turned outwards automatically. */
  K.loft = (rings, cap = true, uvOf) => {
    const m = rings.length, n = rings[0].length, P = [], U = [], I = [];
    rings.forEach((r, i) => { for (let j = 0; j <= n; j++) { const p = r[j % n]; P.push(p[0], p[1], p[2]); const q = uvOf ? uvOf(i, j / n) : [i / (m - 1), j / n]; U.push(q[0], q[1]); } });
    for (let i = 0; i < m - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    let vol = 0; for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3]; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
    const flip = vol < 0; if (flip) for (let k = 0; k < I.length; k += 3) { const q = I[k]; I[k] = I[k + 1]; I[k + 1] = q; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    const N = g.attributes.normal, v = new T.Vector3(), w = new T.Vector3();
    for (let i = 0; i < m; i++) { const a = i * (n + 1), b = a + n; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
    if (!cap) return g;
    const q = g.toNonIndexed(), p2 = Array.from(q.attributes.position.array), n2 = Array.from(q.attributes.normal.array), u2 = Array.from(q.attributes.uv.array);
    for (const e of [0, m - 1]) {
      const r = rings[e], c = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / n), o = rings[e ? m - 2 : 1], oc = [0, 1, 2].map(k => o.reduce((s, p) => s + p[k], 0) / n), out = new T.Vector3(c[0] - oc[0], c[1] - oc[1], c[2] - oc[2]).normalize();
      for (let j = 0; j < n; j++) { let a = r[j], b = r[(j + 1) % n]; v.set(a[0] - c[0], a[1] - c[1], a[2] - c[2]).cross(w.set(b[0] - c[0], b[1] - c[1], b[2] - c[2])); if (v.dot(out) < 0) [a, b] = [b, a]; for (const p of [c, a, b]) { p2.push(...p); n2.push(out.x, out.y, out.z); u2.push(e ? 1 : 0, .5); } }
    }
    const f = new T.BufferGeometry(); f.setAttribute('position', new T.Float32BufferAttribute(p2, 3)); f.setAttribute('normal', new T.Float32BufferAttribute(n2, 3)); f.setAttribute('uv', new T.Float32BufferAttribute(u2, 2)); return f;
  };
  /* Smooth body along x. Station: [x, centre y, half width, height above centre, depth below centre, squareness (2 = ellipse), centre z].
     Texture u runs along x. Texture v runs round the section: 0 underside, 0.25 the +z side, 0.5 top, 0.75 the -z side. */
  K.hull = (st, o = {}) => {
    const M0 = o.along || 90, N = o.round || 48, f = st[0].length, rings = [], n = st.length, x0 = st[0][0], x1 = st[n - 1][0];
    const cr = (a, b, c, d, h0, h1, h2, t) => { // cubic with slopes limited so the skin never bulges between stations
      const s0 = (b - a) / h0, s1 = (c - b) / h1, s2 = (d - c) / h2, m1 = s0 * s1 <= 0 ? 0 : 2 * s0 * s1 / (s0 + s1), m2 = s1 * s2 <= 0 ? 0 : 2 * s1 * s2 / (s1 + s2), t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * h1 * m1 + (3 * t2 - 2 * t3) * c + (t3 - t2) * h1 * m2;
    };
    for (let i = 0; i <= M0; i++) {
      let u = i / M0; if (o.ends) u = K.lerp(u, .5 - .5 * Math.cos(Math.PI * u), o.ends);
      const x = K.lerp(x0, x1, u); let k = 0; while (k < n - 2 && Math.abs(x - x0) > Math.abs(st[k + 1][0] - x0)) k++;
      const A = st[Math.max(0, k - 1)], B = st[k], C = st[k + 1], D = st[Math.min(n - 1, k + 2)], h1 = C[0] - B[0], h0 = k ? B[0] - A[0] : h1, h2 = k < n - 2 ? D[0] - C[0] : h1, t = (x - B[0]) / h1, q = [x];
      for (let j = 1; j < f; j++) q.push(cr(k ? A[j] : 2 * B[j] - C[j], B[j], C[j], k < n - 2 ? D[j] : 2 * C[j] - B[j], h0, h1, h2, t));
      const e = 2 / (q[5] || 2), r = [];
      for (let j = 0; j < N; j++) { const a = -Math.PI / 2 + j / N * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), y = Math.sign(s) * Math.pow(Math.abs(s), e); r.push([x, q[1] + y * (s > 0 ? q[3] : q[4]), (q[6] || 0) + Math.sign(c) * Math.pow(Math.abs(c), e) * q[2]]); }
      rings.push(r);
    }
    const g = K.loft(rings, o.cap !== false, (i, v) => [(rings[i][0][0] - Math.min(x0, x1)) / Math.abs(x1 - x0), v]); return g;
  };
  /* Tapered wing with a rounded aerofoil section. The leading edge points to +x; the span runs along ±z (or up with o.up). */
  K.wing = o => {
    const N = 14, pr = []; for (let i = 0; i <= N; i++) { const x = .5 - .5 * Math.cos(Math.PI * i / N), y = 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4); pr.push([x, y]); }
    const sec = [...pr.map(p => [p[0], p[1]]), ...pr.slice(1, -1).reverse().map(p => [p[0], -p[1]])], R = [], S = o.steps || 6;
    for (let i = 0; i <= S; i++) { const u = i / S, c = K.lerp(o.c0, o.c1, u), z = u * o.span, th = K.lerp(o.t0 || .12, o.t1 || o.t0 || .12, u) * c, le = -(o.sweep || 0) * u, d = (o.dih || 0) * u, cam = o.camber || 0;
      R.push(sec.map(([x, y]) => { const yy = y * th + cam * c * 4 * x * (1 - x), xx = -x * c, a = o.pitch || 0, X = le + xx * Math.cos(a) - yy * Math.sin(a), Y = xx * Math.sin(a) + yy * Math.cos(a); return o.up ? [X, z, Y] : [X, Y + d, z * (o.side || 1)]; })); }
    return K.loft(R);
  };
  K.rod = (b, mat, p, q, r = .02, s = 8) => { const a = new T.Vector3(...p), c = new T.Vector3(...q), d = c.clone().sub(a), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); a.add(c).multiplyScalar(.5); b.add(new T.CylinderGeometry(r, r, L, s), mat, a.toArray(), [e.x, e.y, e.z]); };
  /* Square lattice tower standing on (x, y, z) */
  K.truss = (b, mat, x, y, z, w, h, bays, r = .03) => {
    const h2 = w / 2, c = [[-h2, -h2], [h2, -h2], [h2, h2], [-h2, h2]];
    c.forEach(p => b.add(K.box(r * 2.4, h, r * 2.4), mat, [x + p[0], y + h / 2, z + p[1]]));
    for (let i = 0; i <= bays; i++) for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4], y0 = y + h * i / bays, y1 = y + h * (i + 1) / bays; K.rod(b, mat, [x + p[0], y0, z + p[1]], [x + q[0], y0, z + q[1]], r, 6); if (i < bays) K.rod(b, mat, i % 2 ? [x + p[0], y0, z + p[1]] : [x + q[0], y0, z + q[1]], i % 2 ? [x + q[0], y1, z + q[1]] : [x + p[0], y1, z + p[1]], r * .75, 6); }
  };
  const ZX = g => { g.rotateX(Math.PI / 2); return g; };
  K.zcyl = (r1, r2, h, s = 32) => ZX(K.cyl(r1, r2, h, s));
  K.zlathe = (p, s) => ZX(K.lathe(p, s));
  K.xlathe = (p, s) => { const g = K.lathe(p, s); g.rotateZ(-Math.PI / 2); return g; }; // profile axis along +x
  /* Paint with a drawn livery on a K.hull body */
  K.livery = (w, h, draw, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ map: K.canvasTex(w, h, draw), metalness: .15, roughness: .32, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .8 }, o));
  /* Cuts everything in a group at x = ±half, the ends of the display base. */
  K.clip = (g, half) => {
    LAB.engine.renderer.localClippingEnabled = true;
    const pl = [new T.Plane(new T.Vector3(1, 0, 0), half), new T.Plane(new T.Vector3(-1, 0, 0), half)];
    g.traverse(o => { if (o.isMesh) o.material = K.once('clip' + half + o.material.uuid, () => { const m = o.material.clone(); m.clippingPlanes = pl; m.clipShadows = true; return m; }); }); return g;
  };
  /* Moving-ground scenery: the view travels with the vehicle, so the ground passes by exactly the distance travelled. */
  LAB.roller = (root, half) => {
    const it = [], tx = [];
    return {
      /* period P: the object returns every P metres. No period: it stands at one place, x0 metres ahead of the start. */
      add(g, x0, P) { K.clip(g, half); root.add(g); it.push({ g, x0, P }); return g; },
      /* make(): one stretch of scenery, len metres long and centred on x = 0. Two copies take turns, so the row never ends. */
      tile(make, len) { for (const k of [0, 1]) { const g = make(k); g.userData.r = len / 2; this.add(g, k * len, 2 * len); } },
      tex(t, P) { t.wrapS = T.RepeatWrapping; tx.push({ t, P }); return t; },
      set(s) { for (const o of it) { let x = (o.g.userData.x0 === undefined ? o.x0 : o.g.userData.x0) - s; if (o.P) x = ((x + o.P / 2) % o.P + o.P) % o.P - o.P / 2; o.g.position.x = x; o.g.visible = Math.abs(x) < half + (o.g.userData.r || 8); } for (const o of tx) o.t.offset.x = (s / o.P) % 1; }
    };
  };
  /* Flat ground strip with a drawn texture that repeats every P metres along x. */
  K.strip = (L, D, P, w, h, draw, mat = {}) => {
    const t = K.canvasTex(w, h, draw, { repeat: [1, 1] }); t.wrapT = T.ClampToEdgeWrapping; const g = new T.PlaneGeometry(L, D).rotateX(-Math.PI / 2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) - .5) * L / P);
    const m = K.mesh(g, new T.MeshStandardMaterial(Object.assign({ map: t, roughness: .92 }, mat)), null, null, false); m.tex = t; return m;
  };
  K.noise = (g, w, h, n, seed, a = .1) => { const r = K.rng(seed); for (let i = 0; i < n; i++) { const v = r() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${r() * a})`; const s = 1 + r() * 2; g.fillRect(r() * w, r() * h, s, s); } };
  LAB.timed = (s, after) => {
    const end = () => { s.done = s.t >= s.tmax - 1e-6; if (after) after(); };
    s.t = 0; s.done = false; s.restart = () => { s.t = 0; s.done = false; };
    s.seek = t => { s.t = t > s.tmax - .05 * (s.fine || 1) ? s.tmax : t; end(); }; // the last slider step always reaches the end
    s.step = dt => { s.t = Math.min(s.tmax, s.t + dt); end(); };
    return s;
  };
  const F = LAB.fmt; LAB.sg = (v, d = 1) => (+v.toFixed(d) > 0 ? '+' : '') + F(v, d);
  K.base = (b, L, z0, z1, y, k = 1) => { const D = z1 - z0, z = (z0 + z1) / 2; b.add(K.rbox(L, .5 * k, D, .05 * k), M.satin(0x0a3058), [0, y - .25 * k, z]).add(K.box(L - .16 * k, .028 * k, .02 * k), M.glow(0xffc20e, .8), [0, y - .3 * k, z1 + .004 * k], [0, 0, 0], [1, 1, 1], true); };
})();

/* ===== models/parts ===== */
/* Shared materials, display screens, arrows and the view through the windows. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, E = LAB.engine;
  K.TAU = 2 * Math.PI; K.rad = d => d * Math.PI / 180; K.polar = (r, a, y = 0) => [r * Math.cos(a), y, -r * Math.sin(a)];
  K.PUSH = 0xff2f55; K.PULL = 0x2b95ff;
  const std = (k, o) => K.once(k, () => new T.MeshStandardMaterial(o)), phy = (k, o) => K.once(k, () => new T.MeshPhysicalMaterial(o));
  Object.assign(M, {
    shell: (c = 0xd9e1e8) => phy('shell' + c, { color: c, metalness: .1, roughness: .34, clearcoat: .8, clearcoatRoughness: .16, envMapIntensity: .9 }),
    frame: (c = 0x2a333f) => std('frame' + c, { color: c, metalness: .75, roughness: .42 }),
    steel: () => M.metal(0xc3ccd4, .22), chrome: () => M.metal(0xe6ecf0, .08), black: () => std('blk', { color: 0x12171d, metalness: .35, roughness: .5 }),
    copper: () => M.metal(0xd08a55, .3), cyan: (i = 1.6) => M.glow(0x46cfff, i), white: (i = 2) => M.glow(0xeaf6ff, i), gold: (i = 1.3) => M.glow(0xffb52e, i)
  });
  /* Screen with drawn content. set(key, draw) redraws only when the key changes. */
  K.screen = (w, h, px = 512, glow = .95) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    const m = K.mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow, roughness: .18 }), null, null, false); let key = null;
    m.userData.board = [w / 2, h / 2]; m.set = (k, draw) => { k += LAB.endKey || ''; if (k === key) return; key = k; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#04121f'; g.fillRect(0, 0, c.width, c.height); draw(g, c.width, c.height); t.needsUpdate = true; }; return m;
  };
  K.say = (m, a, b, col = '#7fe3ff') => m.set(a + '|' + b + col, (g, w, h) => { g.strokeStyle = 'rgba(90,200,255,.45)'; g.lineWidth = h * .02; g.strokeRect(h * .05, h * .05, w - h * .1, h * .9); g.textAlign = 'center'; g.fillStyle = '#a9c8dc'; g.font = `600 ${h * .19}px system-ui,sans-serif`; g.fillText(a, w / 2, h * .31); g.fillStyle = col; g.font = `800 ${h * .42}px system-ui,sans-serif`; g.fillText(b, w / 2, h * .76); });
  /* Force arrow. Red = push, blue = pull. put(point, heading, length, kind) */
  K.force = r => {
    const g = new T.Group(), mk = c => { const a = K.arrow(c, r), m = a.children[0].material; m.color.multiplyScalar(.3); m.emissiveIntensity = .72; g.add(a); return a; }, a = mk(K.PUSH), b = mk(K.PULL);
    g.put = (p, dir, len, push) => { g.position.set(...p); g.rotation.set(0, dir, 0); a.visible = b.visible = false; const q = push ? a : b; if (len > 1e-4) q.setLen(len); }; return g;
  };

  /* Straight rod between two points, updated every frame */
  K.link = (mat, r) => { const m = K.mesh(new T.CylinderGeometry(r, r, 1, 10), mat, null, null, false), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); m.put = (p, q) => { a.set(...p); b.set(...q); m.position.copy(a).add(b).multiplyScalar(.5); b.sub(a); const L = b.length(); m.visible = L > 1e-4; m.scale.y = Math.max(L, 1e-4); m.quaternion.setFromUnitVectors(up, b.normalize()); }; return m; };

  const city = () => K.canvasTex(4096, 1024, (g, w, h) => {
    const r = K.rng(11), s = g.createLinearGradient(0, 0, 0, h); [[0, '#061028'], [.4, '#12315c'], [.62, '#3f6f9c'], [.72, '#d9925a'], [.76, '#f0b070'], [1, '#1a2a44']].forEach(q => s.addColorStop(...q)); g.fillStyle = s; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${r() * .7})`; g.fillRect(r() * w, r() * h * .42, 1.6, 1.6); }
    for (let L = 0; L < 3; L++) { const c = [[62, 88, 120], [28, 48, 78], [9, 19, 38]][L]; g.fillStyle = `rgb(${c})`; let x = 0; g.beginPath(); g.moveTo(0, h);
      if (!L) { for (x = 0; x <= w; x += 8) g.lineTo(x, h * (.7 - .05 * Math.sin(x * .0046) - .035 * Math.sin(x * .0123 + 1) - .012 * Math.sin(x * .051))); g.lineTo(w, h); g.fill(); continue; }
      while (x < w) { const bw = 26 + r() * 74, bh = h * ((L === 1 ? .3 : .2) + r() * r() * (L === 1 ? .34 : .3)), y = h - bh; g.fillStyle = `rgb(${c})`; const k = r(); g.beginPath(); if (k < .3) { g.moveTo(x, h); g.lineTo(x + bw * .12, y); g.lineTo(x + bw * .5, y - bw * .55); g.lineTo(x + bw * .88, y); g.lineTo(x + bw, h); } else if (k < .5) { g.moveTo(x, h); g.quadraticCurveTo(x + bw * .2, y, x + bw * .5, y - 20); g.quadraticCurveTo(x + bw * .8, y, x + bw, h); } else g.rect(x, y, bw, bh); g.fill();
        for (let yy = y + 8; yy < h - 8; yy += 9) for (let xx = x + bw * .2; xx < x + bw * .8; xx += 7) if (r() < (L === 1 ? .16 : .24)) { g.fillStyle = r() < .7 ? `rgba(255,214,150,${.4 + r() * .6})` : 'rgba(130,220,255,.9)'; g.fillRect(xx, yy, 3.4, 3); }
        x += bw * (.75 + r() * .7); } }
  });
  LAB.city = city; LAB.std = std; LAB.phy = phy;
})();

/* ===== models/glassware ===== */
/* Bench instruments and glassware. Every function adds its parts to a batch, standing on (x, y, z). */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, W = LAB.ware = {}, one = [1, 1, 1];
  const glass = () => M.glass(0xd6eef8, .2), liq = c => LAB.phy('liq' + c, { color: c, roughness: .06, transparent: true, opacity: .74, clearcoat: 1, depthWrite: false });
  W.flask = (b, x, y, z, k = 1, c = 0x2f9fe0) => { // conical flask, 250 mL shape
    b.add(K.once('w-fl', () => K.lathe([[0, 0], [.04, 0], [.043, .004], [.041, .014], [.016, .092], [.0145, .1], [.0145, .128], [.018, .132]], 40)), glass(), [x, y, z], [0, 0, 0], [k, k, k]);
    b.add(K.once('w-fll', () => K.lathe([[0, .003], [.0405, .003], [.0395, .014], [.0275, .055], [0, .055]], 40)), liq(c), [x, y, z], [0, 0, 0], [k, k, k]);
  };
  W.beaker = (b, x, y, z, k = 1, c = 0xffb347) => {
    b.add(K.once('w-bk', () => K.lathe([[0, 0], [.034, 0], [.037, .004], [.037, .096], [.041, .1]], 40)), glass(), [x, y, z], [0, 0, 0], [k, k, k]);
    if (c) b.add(K.once('w-bkl', () => K.lathe([[0, .003], [.0352, .003], [.0352, .058], [0, .058]], 40)), liq(c), [x, y, z], [0, 0, 0], [k, k, k]);
  };
  W.cylinder = (b, x, y, z, c = 0x38d39f) => {
    b.add(K.once('w-cyb', () => K.lathe([[0, 0], [.034, 0], [.034, .006], [.014, .012], [0, .012]], 6)), M.shell(0x4aa3d8), [x, y, z]);
    b.add(K.once('w-cy', () => K.lathe([[0, .01], [.0135, .01], [.0135, .25], [.016, .256]], 32)), glass(), [x, y, z]).add(K.once('w-cyl', () => K.lathe([[0, .012], [.0125, .012], [.0125, .15], [0, .15]], 32)), liq(c), [x, y, z]);
  };
  W.bottle = (b, x, y, z, k = 1, c = 0x6b3b16, cap = 0x1f74d6) => {
    b.add(K.once('w-bo', () => K.lathe([[0, 0], [.038, 0], [.041, .004], [.041, .1], [.034, .118], [.017, .13], [.017, .142], [0, .142]], 32)), LAB.phy('bo' + c, { color: c, roughness: .12, clearcoat: 1, metalness: 0 }), [x, y, z], [0, 0, 0], [k, k, k]);
    b.add(K.once('w-boc', () => K.cyl(.0205, .0205, .024, 28)), M.satin(cap), [x, y + .15 * k, z], [0, 0, 0], [k, k, k]).add(K.once('w-bol', () => new T.CylinderGeometry(.0428, .0428, .05, 28, 1, true, -.9, 1.8)), M.satin(0xeef3f7), [x, y + .055 * k, z], [0, 0, 0], [k, k, k]);
  };
  W.tubes = (b, x, y, z) => {
    for (const e of [.035, .095]) b.add(K.rbox(.3, .01, .07, .004, 1), M.shell(0xdfe7ee), [x, y + e, z]); for (const s of [-1, 1]) b.add(K.rbox(.012, .11, .07, .004, 1), M.shell(0xdfe7ee), [x + s * .145, y + .055, z]);
    [0xe0405a, 0xffb347, 0x35c98f, 0x2f9fe0, 0x8a5be0, 0x35c98f].forEach((c, i) => { const q = x - .11 + i * .044; b.add(K.once('w-tt', () => K.lathe([[0, 0], [.006, .002], [.009, .009], [.009, .14], [.0105, .142]], 20)), glass(), [q, y + .006, z]).add(K.once('w-ttl', () => K.lathe([[0, .001], [.0075, .009], [.0075, .07], [0, .07]], 16)), liq(c), [q, y + .006, z]); });
  };
  W.microscope = (b, x, y, z, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry), at = (g, m, px, py, pz, rz = 0) => { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)))); b.add(g, m, [x + px * c + pz * s, y + py, z - px * s + pz * c], [e.x, e.y, e.z]); }, w = M.shell(0xeaf0f4), d = M.black();
    at(K.rbox(.24, .045, .17, .018), w, 0, .023, 0); at(K.once('w-ma', () => K.extrude([[-.11, .04], [-.045, .04], [-.05, .2], [-.03, .28], [.07, .3], [.07, .34], [-.06, .345], [-.1, .29], [-.115, .16]], .062, .012)), w, 0, 0, 0);
    at(K.rbox(.15, .014, .14, .005), d, .03, .15, 0); at(K.cyl(.028, .034, .05, 28), d, .045, .115, 0); at(K.cyl(.034, .03, .03, 28), M.steel(), .045, .29, 0);
    for (const [q, r] of [[0, 0], [.024, .35], [-.024, -.35]]) at(K.cyl(.0075, .011, .06, 18), M.steel(), .045 + q, .255, 0, r); at(K.cyl(.017, .019, .13, 24), d, -.02, .4, .022, .6); at(K.cyl(.017, .019, .13, 24), d, -.02, .4, -.022, .6); at(K.rbox(.09, .05, .08, .02), w, .01, .35, 0);
    for (const e of [-1, 1]) at(K.zcyl(.024, .024, .02, 28), d, -.08, .1, e * .042); at(K.cyl(.014, .014, .006, 20), M.white(2.4), .045, .049, 0);
  };
  W.scope = (b, x, y, z) => {
    b.add(K.rbox(.4, .24, .2, .02), M.shell(0x5a6b7e), [x, y + .13, z]).add(K.rbox(.385, .22, .02, .008), M.black(), [x, y + .13, z + .095]);
    b.add(new T.PlaneGeometry(.23, .16), LAB.wave(0), [x - .06, y + .14, z + .111], [0, 0, 0], one, true); for (let i = 0; i < 6; i++) b.add(K.zcyl(.011, .012, .014, 20), M.steel(), [x + .085 + (i % 2) * .05, y + .19 - (i >> 1) * .05, z + .11]);
    for (let i = 0; i < 4; i++) b.add(K.zcyl(.008, .008, .02, 16), M.metal(0xd8b25a, .3), [x - .14 + i * .05, y + .038, z + .11]);
  };
  W.centrifuge = (b, x, y, z) => { b.add(K.lathe([[0, 0], [.15, 0], [.16, .02], [.16, .13], [.13, .19], [.05, .215], [0, .217]], 48), M.shell(0xe6edf2), [x, y, z]).add(new T.TorusGeometry(.158, .004, 8, 60), M.cyan(1.5), [x, y + .135, z], [Math.PI / 2, 0, 0], one, true).add(K.rbox(.12, .05, .03, .008), M.black(), [x, y + .06, z + .152]).add(K.box(.07, .02, .004), M.cyan(1.3), [x, y + .063, z + .169], [0, 0, 0], one, true); };
  W.tap = (b, x, y, z) => { b.add(K.rbox(.56, .03, .4, .02), M.steel(), [x, y - .005, z]).add(K.rbox(.48, .012, .32, .005), M.black(), [x, y + .008, z]).add(K.tube([[0, 0, -.17], [0, .2, -.17], [0, .33, -.15], [0, .36, -.07], [0, .3, -.01]], .012, 50, 14, false, .5), M.chrome(), [x, y, z]).add(K.cyl(.022, .026, .05, 24), M.chrome(), [x, y + .02, z - .17]); };
  W.stool = (b, x, z) => { // y = 0 is the floor
    b.add(K.cyl(.17, .165, .05, 48), M.rubber(), [x, .62, z]).add(new T.TorusGeometry(.168, .006, 8, 60), M.cyan(1.2), [x, .6, z], [Math.PI / 2, 0, 0], one, true).add(K.cyl(.025, .025, .5, 24), M.chrome(), [x, .34, z]).add(K.cyl(.04, .05, .1, 24), M.black(), [x, .1, z]); for (let i = 0; i < 5; i++) { const a = i * K.TAU / 5; b.add(K.rbox(.26, .03, .045, .012, 1), M.shell(0xb7c2cc), [x + .13 * Math.cos(a), .07, z - .13 * Math.sin(a)], [0, a, 0]).add(new T.SphereGeometry(.027, 16, 12), M.rubber(), [x + .25 * Math.cos(a), .027, z - .25 * Math.sin(a)]); }
  };
})();

/* ===== models/room ===== */
/* The science laboratory: counters, fume cupboard, glass cabinets, windows, shelves and light panels. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, E = LAB.engine, W = LAB.ware, one = [1, 1, 1], ZERO = [0, 0, 0];
  const wall = () => LAB.std('r-wall', { color: 0x46525f, roughness: .6, metalness: .05 }), panel = () => M.shell(0x6b7a8a), door = () => M.shell(0x74859a);
  LAB.wave = k => K.once('wave' + k, () => new T.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveIntensity: .75, roughness: .2, emissiveMap: K.canvasTex(512, 356, (g, w, h) => {
    g.fillStyle = '#04141f'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,190,230,.22)'; for (let x = 0; x <= w; x += 51) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 51) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    ['#54e0ff', '#ffc04a'].forEach((c, j) => { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); for (let x = 0; x < w; x += 3) g.lineTo(x, h * (.36 + j * .32) + Math.sin(x * (.035 + .02 * j + k * .01)) * h * .13); g.stroke(); });
  }) }));
  LAB.room = (sim, o = {}) => {
    const y = o.y === undefined ? -.9 : o.y, X = 5.2, ZB = -4.2, ZF = 5.4, H = 3.3, g = new T.Group(), side = [0, 1, 2, 3].map(() => new K.Batch()), up = new K.Batch(), b = side[0], b1 = side[1], low = new K.Batch(), lg = new T.Group(); g.position.y = y; sim.root.add(g); g.add(lg);
    // shell of the room: [axis length, position, turn]
    const walls = [[2 * X, [0, ZB], 0], [ZF - ZB, [-X, (ZB + ZF) / 2], Math.PI / 2], [ZF - ZB, [X, (ZB + ZF) / 2], -Math.PI / 2], [2 * X, [0, ZF], Math.PI]];
    const on = (w, geo, mat, u, yy, d, ns, rx = 0) => { const [, p, a] = walls[w], c = Math.cos(a), s = Math.sin(a), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(0, a, 0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(rx, 0, 0)))); side[w].add(geo, mat, [p[0] + u * c + d * s, yy, p[1] - u * s + d * c], [e.x, e.y, e.z], one, ns); };
    const win = (w, u, wd) => { // window with the evening city behind it
      on(w, K.rbox(wd + .2, 1.62, .1, .03, 1), M.shell(0x7d8b9a), u, 1.95, .02); on(w, new T.PlaneGeometry(wd, 1.42), K.once('r-sky' + wd + w, () => { const m = new T.MeshBasicMaterial({ map: K.once('citytx', LAB.city) }); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(wd * .1, .55); m.map.offset.set(.13 + w * .21, .16); m.color.setScalar(.95); return m; }), u, 1.95, .073, true);
      on(w, new T.PlaneGeometry(wd, 1.42), M.glass(0xcfe6ee, .06), u, 1.95, .09, true); const n = Math.round(wd / .95); for (let i = 1; i < n; i++) on(w, K.rbox(.05, 1.44, .07, .012, 1), M.shell(0x8d9aa8), u - wd / 2 + i * wd / n, 1.95, .09); on(w, K.rbox(wd + .3, .04, .18, .012, 1), M.shell(0xdfe7ee), u, 1.13, .1);
    };
    walls.forEach(([L], w) => {
      on(w, K.box(L, H, .1), wall(), 0, H / 2, -.05); on(w, K.rbox(L, .12, .06, .015, 1), M.black(), 0, .06, .03); on(w, K.box(L, .022, .02), M.cyan(1.1), 0, .135, .035, true); on(w, K.rbox(L, .2, .2, .03, 1), panel(), 0, H - .1, .1); on(w, K.box(L - .4, .03, .02), M.white(1.7), 0, H - .225, .14, true);
      const n = Math.round(L / 1.3); for (let i = 0; i < n; i++) on(w, K.rbox(L / n - .03, 2.72, .05, .02, 1), panel(), (i + .5 - n / 2) * L / n, 1.58, .012);
    });
    // counters with doors, along the back and the left wall
    const counter = (w, u0, u1) => { const L = u1 - u0, n = Math.round(L / .62), q = L / n, m = (u0 + u1) / 2; on(w, K.box(L, .1, .5), M.black(), m, .05, .29); on(w, K.box(L - .1, .014, .01), M.cyan(1.3), m, .085, .545, true); on(w, K.box(L, .74, .58), M.shell(0x4e5b69), m, .47, .3); on(w, K.rbox(L + .04, .045, .68, .012, 1), LAB.std('r-epoxy', { color: 0x1d252e, roughness: .28, metalness: .2 }), m, .868, .335); on(w, K.rbox(L, .1, .02, .006, 1), LAB.std('r-epoxy', {}), m, .94, .055);
      for (let i = 0; i < n; i++) { const u = u0 + (i + .5) * q; if (i % 3 === 1) for (let k = 0; k < 3; k++) { on(w, K.rbox(q - .016, .226, .025, .008, 1), door(), u, .235 + k * .236, .6); on(w, K.rbox(.2, .014, .02, .006, 1), M.steel(), u, .3 + k * .236, .622); } else { on(w, K.rbox(q - .016, .7, .025, .008, 1), door(), u, .472, .6); on(w, K.rbox(.014, .2, .02, .006, 1), M.steel(), u + (i % 3 ? -1 : 1) * (q / 2 - .06), .66, .622); } } };
    counter(0, -5.1, 5.1); counter(1, -2.6, 3.4);
    // glass wall cabinets
    const cab = (w, u, wd) => {
      on(w, K.box(wd, .84, .02), M.shell(0xcdd7e0), u, 1.98, .05); for (const e of [-1, 1]) on(w, K.rbox(.025, .86, .32, .008, 1), door(), u + e * wd / 2, 1.98, .2); for (const e of [1.555, 1.835, 2.115, 2.405]) on(w, K.rbox(wd, .02, .3, .006, 1), door(), u, e, .19); for (const e of [1.545, 2.385]) on(w, K.box(wd - .06, .008, .012), M.white(1.8), u, e, .33, true);
      for (const e of [-1, 1]) { on(w, new T.PlaneGeometry(wd / 2 - .02, .82), M.glass(0xcfe6ee, .09), u + e * wd / 4, 1.98, .355, true); on(w, K.rbox(.012, .16, .016, .005, 1), M.steel(), u + e * .035, 1.78, .365); on(w, K.rbox(.014, .84, .014, .004, 1), M.steel(), u + e * .012, 1.98, .355); }
      const [, p, a] = walls[w], c = Math.cos(a), s = Math.sin(a), r = K.rng(w * 7 + (u * 10 | 0)), C = [0x6b3b16, 0x1d5f8f, 0xdfe7ee, 0x6b3b16, 0x2f7d58];
      for (let k = 0; k < 3; k++) { const m = Math.floor(wd / .125); for (let i = 0; i < m; i++) { const q = u - wd / 2 + .08 + i * (wd - .12) / m, d = .17 + r() * .06, P = [p[0] + q * c + d * s, 1.566 + k * .28, p[1] - q * s + d * c], t = r(); if (t < .5) W.bottle(side[w], ...P, .9 + r() * .5, C[r() * 5 | 0], r() < .5 ? 0x1f74d6 : 0xdc143c); else if (t < .72) W.flask(side[w], ...P, 1.2, [0x2f9fe0, 0xffb347, 0x35c98f][r() * 3 | 0]); else if (t < .9) W.beaker(side[w], ...P, 1.3, r() < .5 ? 0x8a5be0 : 0xffb347); } }
    };
    cab(0, 2.35, 1.5); cab(0, 3.98, 1.5); cab(1, -1.7, 1.5); cab(1, 1.1, 1.5);
    // display wall
    cab(0, .15, 1.9);
    // fume cupboard
    { const u = -2.45, f = (geo, mat, du, yy, d, ns) => on(0, geo, mat, u + du, yy, d, ns); f(K.box(1.56, 1.5, .03), M.shell(0x8392a0), 0, 1.66, .07); for (const e of [-1, 1]) f(K.rbox(.09, 1.5, .72, .02), panel(), e * .78, 1.64, .38); f(K.rbox(1.66, .4, .76, .03), door(), 0, 2.4, .39); f(K.box(1.2, .02, .03), M.white(2.4), 0, 2.19, .5, true); f(K.rbox(1.0, .16, .02, .01), M.black(), -.1, 2.42, .775); f(new T.PlaneGeometry(.34, .12), LAB.wave(1), -.36, 2.42, .787, true); f(K.box(.28, .02, .004), M.cyan(1.5), .1, 2.42, .787, true);
      f(new T.PlaneGeometry(1.46, .66), M.glass(0xcfe6ee, .12), 0, 1.86, .7, true); f(K.rbox(1.48, .03, .03, .008, 1), M.steel(), 0, 1.53, .705); f(K.cyl(.17, .17, 1, 32), M.metal(0xa9b4be, .35), .3, 2.95, .36); f(K.cyl(.19, .19, .05, 32), M.black(), .3, 2.63, .36);
      W.flask(b, u - .4, .892, ZB + .34, 1.9, 0x35c98f); W.beaker(b, u - .08, .892, ZB + .42, 1.6, 0xffb347); b.add(K.rbox(.2, .05, .2, .012), M.shell(), [u + .36, .917, ZB + .36]).add(K.cyl(.07, .07, .008, 40), M.black(), [u + .36, .946, ZB + .36]); W.flask(b, u + .36, .95, ZB + .36, 1.6, 0xe0405a); }
    // instruments on the counters
    const yc = .892, zc = ZB + .36; W.microscope(b, -1.0, yc, zc, -.5); W.scope(b, -.35, yc, zc - .05); W.tubes(b, .22, yc, zc); W.flask(b, .55, yc, zc + .05, 1.5, 0x2f9fe0); W.beaker(b, .72, yc, zc - .06, 1.4, 0x8a5be0); W.tap(b, 1.5, yc, zc); W.cylinder(b, 2.0, yc, zc); W.cylinder(b, 2.12, yc, zc - .08, 0xffb347); W.centrifuge(b, 2.6, yc, zc); W.tubes(b, 3.15, yc, zc); W.bottle(b, 3.6, yc, zc, 1.3); W.bottle(b, 3.74, yc, zc - .05, 1.3, 0x1d5f8f, 0xdc143c); W.scope(b, 4.3, yc, zc - .05); W.bottle(b, -3.75, yc, zc, 1.4); W.flask(b, -4.0, yc, zc, 1.7, 0xffb347); W.centrifuge(b, -4.6, yc, zc);
    W.microscope(b1, -X + .36, yc, 2.2, .3); W.tubes(b1, -X + .36, yc, 1.4); W.scope(b1, -X + .4, yc, -.2); W.flask(b1, -X + .36, yc, .5, 1.8, 0x35c98f); W.beaker(b1, -X + .4, yc, .72, 1.6);
    // windows, door, shelves
    win(2, .4, 5.6); win(3, 1.6, 3.8); on(3, K.rbox(1.2, 2.3, .08, .03), M.black(), -2.6, 1.15, .04); for (const e of [-1, 1]) { on(3, K.rbox(.55, 2.14, .06, .02), door(), -2.6 + e * .28, 1.1, .08); on(3, K.box(.02, 1.4, .012), M.cyan(1.5), -2.6 + e * .05, 1.2, .115, true); }
    for (const u of [-3.1, 3.6]) { const w = 2; for (const e of [-.55, .55]) on(w, K.rbox(.04, 2.1, .42, .01, 1), M.frame(), u + e, 1.05, .24); for (let k = 0; k < 5; k++) { on(w, K.rbox(1.1, .03, .42, .01, 1), M.shell(0xb7c2cc), u, .12 + k * .47, .24); if (k < 4) for (let j = 0; j < 4; j++) on(w, K.rbox(.22, .16 + ((j + k) % 3) * .07, .3, .014, 1), [M.shell(0x3f77ad), door(), M.shell(0xd98a2b), M.frame(0x55647a)][(j + 2 * k) % 4], u - .39 + j * .26, .135 + (.16 + ((j + k) % 3) * .07) / 2 + k * .47, .24); } }
    // gas cylinders in a rack
    [[0x2f6fae], [0x3a8f63], [0x9aa5b0]].forEach(([c], i) => { const x = -X + .24, z = -2.1 - i * .27 - .3; b1.add(K.once('r-gas', () => K.lathe([[0, 0], [.105, 0], [.11, .02], [.11, 1.15], [.08, 1.27], [.03, 1.33], [0, 1.33]], 36)), M.paint(c), [x, 0, z]).add(K.cyl(.02, .02, .09, 18), M.metal(0xd8b25a, .3), [x, 1.37, z]).add(K.rbox(.09, .035, .035, .01, 1), M.metal(0xd8b25a, .3), [x + .04, 1.4, z]).add(K.zcyl(.03, .03, .02, 24), M.steel(), [x + .1, 1.42, z]); });
    // ceiling with light panels, a service carrier above the bench
    const lamp = M.white(2.1); for (const z of [-2.6, 0, 2.6]) for (const x of [-3.2, 0, 3.2]) up.add(K.rbox(2.3, .05, .5, .015, 1), M.shell(0x8795a6), [x, H - .03, z]).add(K.box(2.16, .02, .36), lamp, [x, H - .056, z], ZERO, one, true); for (const x of [-1.6, 1.6]) up.add(K.box(.02, .012, ZF - ZB - .5), M.cyan(1), [x, H - .01, .6], ZERO, one, true);
    for (const [z, r, m] of [[-1.35, .07, M.metal(0xb9c4cd, .35)], [-1.55, .035, M.copper()], [1.45, .05, M.metal(0xb9c4cd, .35)]]) up.add(K.cyl(r, r, 2 * X, 20), m, [0, H - .22, z], [0, 0, Math.PI / 2]);
    const [w0, w1, w2, w3, wu] = [...side, up].map(q => { const o = new T.Group(); q.build(o); o.children.forEach(m => { m.castShadow = m.receiveShadow = false; }); g.add(o); return o; });
    /* A wall or the ceiling is left out while the camera is outside it, so that it never blocks the view. */
    sim.cull = p => { w0.visible = p.z > ZB + .7; w1.visible = p.x > -X + .7; w2.visible = p.x < X - .5; w3.visible = p.z < ZF - .3; wu.visible = p.y < H + y - .4; }; W.stool(low, -1.75, -1.15); W.stool(low, 1.8, -1.0); low.build(lg);
    const ce = K.mesh(new T.PlaneGeometry(2 * X, ZF - ZB).rotateX(Math.PI / 2), LAB.std('r-ceil', { color: 0x55616e, roughness: .8, emissive: 0x55616e, emissiveIntensity: .12 }), [0, H, (ZF + ZB) / 2], null, false); ce.receiveShadow = false; g.add(ce);
    const f = K.mesh(new T.PlaneGeometry(2 * X, ZF - ZB).rotateX(-Math.PI / 2), LAB.std('r-floor', { roughness: .3, metalness: .1, envMapIntensity: .8, map: K.once('r-tiles', () => K.canvasTex(1024, 1024, (c, w) => { const r = K.rng(4); c.fillStyle = '#222b35'; c.fillRect(0, 0, w, w); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 62 + r() * 9 | 0; c.fillStyle = `rgb(${v - 14},${v},${v + 11})`; c.fillRect(i * 256 + 3, j * 256 + 3, 250, 250); } K.noise(c, w, w, 26000, 9, .1); }, { repeat: [4.6, 4.2] })) }), [0, 0, (ZF + ZB) / 2], null, false); g.add(f);
    return { g, hide: [f, lg] };
  };
  /* Laboratory island bench. Its polished top is at y = 0. */
  LAB.island = (sim, L, D, o = {}) => {
    const g = new T.Group(), b = new K.Batch(), h = .9; sim.root.add(g); const n = Math.round(L / .6), q = (L - .16) / n;
    b.add(K.rbox(L, .045, D, .014), LAB.std('r-epoxy', { color: 0x1d252e, roughness: .28, metalness: .2 }), [0, -.0285, 0]).add(K.box(L - .06, .012, .006), M.cyan(1.8), [0, -.058, D / 2 - .035], ZERO, one, true).add(K.box(L - .06, .012, .006), M.cyan(1.8), [0, -.058, -D / 2 + .035], ZERO, one, true).add(K.box(L - .14, .74, D - .16), M.shell(0x56636f), [0, -.425, 0]).add(K.box(L - .3, .1, D - .3), M.black(), [0, -.85, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const x = (i + .5 - n / 2) * q; for (let k = 0; k < 3; k++) b.add(K.rbox(q - .014, .228, .02, .007, 1), door(), [x, -.19 - k * .238, s * (D / 2 - .075)]).add(K.rbox(.18, .013, .018, .005, 1), M.steel(), [x, -.125 - k * .238, s * (D / 2 - .058)]); }
    b.build(g);
    const top = K.mesh(new T.PlaneGeometry(L - .026, D - .026).rotateX(-Math.PI / 2), E.polished(new T.MeshStandardMaterial({ color: 0x252e39, roughness: .3, metalness: .2, envMapIntensity: .45 }), .42), [0, -.0048, 0], null, false); g.add(top);
    const r = LAB.room(sim, { y: -h, ...o }); sim.mirror = { y: -.005, hide: [g, ...r.hide] }; return g;
  };
})();

/* ===== models/rigs ===== */
/* Shared apparatus: arrows, motion paths, air jets, soft bodies, the air table and the hover puck. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, one = [1, 1, 1], ZERO = [0, 0, 0], AX = new T.Vector3(1, 0, 0), D = new T.Vector3();
  K.FORCE = 0xff2f55; K.SPEED = 0x2b95ff;
  /* Arrow for any direction. put(point, direction, length) */
  K.vec = (color, r) => { const g = new T.Group(), a = K.arrow(color, r), m = a.children[0].material; m.color.multiplyScalar(.3); m.emissiveIntensity = .78; g.add(a); g.put = (p, d, len) => { g.visible = len > 1e-4; if (!g.visible) return; g.position.set(...p); D.set(...d).normalize(); g.quaternion.setFromUnitVectors(AX, D); a.setLen(len); }; return g; };
  /* Motion in one line made of parts with constant acceleration: parts = [[duration, acceleration], ...] */
  K.motion = (x0, v0, parts) => {
    const q = []; let x = x0, v = v0, t = 0; for (const [d, a] of parts) { q.push({ t, d, a, x, v }); x += v * d + a * d * d / 2; v += a * d; t += d; }
    return { T: t, end: { x, v }, parts: q, at(u) { u = K.clamp(u, 0, t); let i = q.length - 1; while (i > 0 && u < q[i].t) i--; const p = q[i], w = u - p.t; return { x: p.x + p.v * w + p.a * w * w / 2, v: p.v + p.a * w, i }; } };
  };
  /* Air streaks that move along +x from x = 0 to x = len */
  LAB.jet = (n, len, spread, r = .0016, seed = 3) => {
    const g = new T.Group(), rnd = K.rng(seed), mt = new T.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending }), geo = K.once('jetg', () => new T.CylinderGeometry(1, .3, 1, 6).rotateZ(Math.PI / 2)), it = [];
    for (let i = 0; i < n; i++) { const m = K.mesh(geo, mt, null, null, false); m.receiveShadow = false; g.add(m); it.push({ m, y: spread[0] * (rnd() - .5), z: spread[1] * (rnd() - .5), o: rnd(), k: .8 + rnd() * .5 }); }
    g.set = (t, on, speed = 1.2) => { g.visible = on; if (on) for (const q of it) { const u = (q.o + t * speed * q.k / len) % 1, w = Math.sin(Math.PI * u); q.m.position.set(u * len, q.y * (1 + u * .5), q.z * (1 + u * .1)); q.m.scale.set(Math.max(.001, len * .16 * w), r * w + 1e-5, r * w + 1e-5); } }; return g;
  };
  /* Soft ball. shape(top height, bottom height, top squareness, bottom squareness): the width follows from constant volume. */
  const I = n => { let s = 0; for (let i = 0; i < 48; i++) s += Math.pow(1 - Math.pow((i + .5) / 48, n), 2 / n); return s / 48; }, I2 = I(2);
  LAB.softBall = (r, mat, keep = 1) => {
    const g = new T.SphereGeometry(1, 56, 40), p = g.attributes.position, nr = g.attributes.normal, B = Float32Array.from(p.array), m = K.mesh(g, mat); m.frustumCulled = false; const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); let last = '';
    m.shape = (ht, hb, nt = 2, nb = 2) => {
      const key = [ht, hb, nt, nb].map(v => v.toFixed(6)).join(); const b0 = r * Math.sqrt(2 * r * I2 / (ht * I(nt) + hb * I(nb))), b = m.width = r + (b0 - r) * keep; if (key === last) return; last = key;
      for (let i = 0; i < p.count; i++) { const x = B[3 * i], y = B[3 * i + 1], z = B[3 * i + 2], c = Math.hypot(x, z), up = y >= 0, n = up ? nt : nb, H = up ? ht : hb, q = Math.pow(c, 2 / n), Y = sp(y, 2 / n), cx = c > 1e-6 ? x / c : 0, cz = c > 1e-6 ? z / c : 0; p.setXYZ(i, b * q * cx, H * Y, b * q * cz); const a = Math.pow(q, n - 1) / b, d = sp(Y, n - 1) / H, l = Math.hypot(a, d) || 1; nr.setXYZ(i, a / l * cx, d / l, a / l * cz); }
      p.needsUpdate = nr.needsUpdate = true;
    }; m.shape(r, r); return m;
  };
  /* Air table: a flat top with many small holes. A puck floats on the air, so friction is almost zero. Surface at y = LAB.AIR. */
  LAB.AIR = .1;
  LAB.airTable = (root, b, hx, hz, dark) => {
    const Y = LAB.AIR, L = 2 * hx + .1, W = 2 * hz + .1; b.add(K.rbox(L, .05, W, .018), M.shell(0xdbe4eb), [0, Y - .034, 0]).add(K.box(L - .08, .007, .004), M.cyan(1.8), [0, Y - .036, W / 2 + .0005], ZERO, one, true).add(K.rbox(L - .16, .03, W - .14, .01), M.black(), [0, .035, 0]);
    for (const s of [-1, 1]) { for (const e of [-1, 1]) b.add(K.cyl(.028, .034, .03, 28), M.black(), [s * (hx - .1), .015, e * (hz - .08)]).add(K.cyl(.02, .02, .03, 24), M.steel(), [s * (hx - .1), .04, e * (hz - .08)]); b.add(K.rbox(L, .028, .03, .01), M.rubber(), [0, Y + .004, s * (hz + .032)]).add(K.rbox(.03, .028, W - .05, .01), M.rubber(), [s * (hx + .032), Y + .004, 0]); }
    const tx = K.canvasTex(2048, Math.round(2048 * hz / hx), (c, w, h) => { c.fillStyle = dark ? '#142130' : '#2f4254'; c.fillRect(0, 0, w, h); const q = w / 62; c.fillStyle = dark ? 'rgba(120,205,255,.34)' : 'rgba(190,220,240,.38)'; for (let y = q / 2; y < h; y += q) for (let x = q / 2; x < w; x += q) { c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); } c.strokeStyle = dark ? 'rgba(110,200,255,.35)' : 'rgba(150,200,235,.22)'; c.lineWidth = 3; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(i * w / 12, 0); c.lineTo(i * w / 12, h); c.stroke(); } for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(0, i * h / 8); c.lineTo(w, i * h / 8); c.stroke(); } });
    root.add(K.mesh(new T.PlaneGeometry(2 * hx, 2 * hz).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tx, roughness: .32, metalness: .12, envMapIntensity: .7 }), [0, Y - .0075, 0], null, false));
  };
  LAB.puck = (r = .04, col = 0xff9d1e) => { const g = new T.Group(), b = new K.Batch(); b.add(K.lathe([[0, 0], [r * .94, 0], [r, .003], [r, .014], [r * .92, .018], [0, .018]], 56), M.shell(0xe6edf2)).add(new T.TorusGeometry(r * 1.0, .0026, 8, 56), M.black(), [0, .008, 0], [Math.PI / 2, 0, 0]).add(K.cyl(r * .72, r * .72, .004, 48), M.paint(col), [0, .019, 0]).add(new T.TorusGeometry(r * .5, .0018, 8, 48), M.cyan(2), [0, .0215, 0], [Math.PI / 2, 0, 0], one, true).add(K.cyl(r * .2, r * .24, .014, 28), M.steel(), [0, .027, 0]); return b.build(g); };
  /* Flat band on a surface, used to mark where a force acts */
  LAB.zone = (geo, color, op) => { const m = K.mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }), null, null, false); m.receiveShadow = false; return m; };
  /* Marks left at equal times, like a multi-flash photograph */
  LAB.dots = (root, n, r, col, op = 1) => { const m = new T.InstancedMesh(new T.RingGeometry(r * .55, r, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }), n), o = new T.Object3D(); m.frustumCulled = false; root.add(m); m.put = list => { const c = Math.min(n, list.length); for (let i = 0; i < c; i++) { o.position.set(...list[i]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = c; m.instanceMatrix.needsUpdate = true; }; m.count = 0; return m; };
  /* Panel display on a stand */
  LAB.monitor = (root, b, w, h, x, y, z, px = 768) => { const s = K.screen(w, h, px); s.position.set(x, y, z); root.add(s); b.add(K.rbox(w + .024, h + .024, .016, .008), M.black(), [x, y, z - .0095]); if (y - h / 2 > .03) b.add(K.cyl(.007, .007, y - h / 2, 16), M.steel(), [x, (y - h / 2) / 2, z - .014]).add(K.cyl(.05, .056, .012, 40), M.black(), [x, .006, z - .014]); return s; };
})();

/* ===== models/beams ===== */
/* Apparatus for this chapter: glass tubes, glowing rays, moving particles, brass plates, coils, power supplies and stands. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, one = [1, 1, 1], ZERO = [0, 0, 0], HP = Math.PI / 2;
  K.NET = 0xffa51e; LAB.e = 1.602e-19;
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  /* Number in scientific notation */
  LAB.sci = (v, d = 2) => { if (!v) return '0'; let e = Math.floor(Math.log10(Math.abs(v)) + 1e-12), m = (v / 10 ** e).toFixed(d); if (Math.abs(+m) >= 10) { e++; m = (v / 10 ** e).toFixed(d); } return m.replace('-', '−') + ' × 10' + String(e).split('').map(c => SUP[c]).join(''); };
  M.brass = () => M.metal(0xd8b25a, .28);
  /* Bench with the laboratory around it. */
  LAB.bench = (span, L = 2.7, D = .95) => { const { scene, root } = LAB.engine.stage(span), s0 = { root }; LAB.island(s0, L, D, { plain: true }); const g = new T.Group(); root.add(g); return { scene, root, s0, g, b: new K.Batch() }; };
  /* A beam that is switched on and then stays on. Moving a control keeps it running. */
  LAB.beamRun = s => { Object.defineProperty(s, 'live', { get: () => s.t > 0 && s.done }); s.wake = () => { if (s.done || !s.t) s.t = s.ON; s.done = false; LAB.app.playing = true; }; return s; };
  /* Glass vessel turned about the x-axis. prof = [[x, radius], ...] joined by a smooth curve */
  LAB.vessel = (prof, n = 70) => { const c = new T.CatmullRomCurve3(prof.map(p => new T.Vector3(p[1], p[0], 0)), false, 'centripetal'); return K.xlathe(c.getPoints(n).map(p => [Math.max(0, p.x), p.y]), 64); };
  /* Glowing ray that follows f(u) = [x, y, z] from u = 0 to u = end. The path lies in an upright plane. */
  LAB.ray = (root, color, r = .004, halo = 3.6, dim = .2) => {
    const N = 72, S = 10, g = new T.Group(), hot = new T.Color(color).multiplyScalar(2.2), ix = []; for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
    const mk = (rad, mat) => { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array((N + 1) * S * 3), 3)); q.setIndex(ix); const m = new T.Mesh(q, mat); m.frustumCulled = false; g.add(m); return { q, rad, mat }; };
    const L = [mk(r, new T.MeshBasicMaterial({ color: hot, side: T.DoubleSide })), mk(r * halo, new T.MeshBasicMaterial({ color, transparent: true, opacity: dim, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }))]; root.add(g);
    g.tint = c => { L[0].mat.color.setHex(c).multiplyScalar(2.2); L[1].mat.color.setHex(c); };
    g.put = (f, end) => { g.visible = end > .001; if (!g.visible) return; for (const o of L) { const P = o.q.attributes.position; for (let i = 0; i <= N; i++) { const u = end * i / N, p = f(u), q = f(Math.min(1, u + .002)), w = f(Math.max(0, u - .002)); let tx = q[0] - w[0], ty = q[1] - w[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; for (let j = 0; j < S; j++) { const a = j / S * 2 * Math.PI, c = Math.cos(a) * o.rad, z = Math.sin(a) * o.rad; P.setXYZ(i * S + j, p[0] - ty * c, p[1] + tx * c, p[2] + z); } } P.needsUpdate = true; } };
    return g;
  };
  /* Many small glowing balls. put([[x, y, z, size?], ...]) */
  LAB.swarm = (root, n, r, color, k = 1.7) => { const m = new T.InstancedMesh(new T.SphereGeometry(r, 14, 10), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) }), n), o = new T.Object3D(); m.frustumCulled = false; m.count = 0; root.add(m); m.tint = c => m.material.color.setHex(c).multiplyScalar(k); m.put = L => { const c = Math.min(n, L.length); for (let i = 0; i < c; i++) { o.position.set(L[i][0], L[i][1], L[i][2]); o.scale.setScalar(L[i][3] === undefined ? 1 : L[i][3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = c; m.instanceMatrix.needsUpdate = true; }; return m; };
  /* Balls spaced evenly along a path, moving with time */
  LAB.along = (f, end, n, t, speed = .55) => { const L = []; for (let i = 0; i < n; i++) { const u = (i / n + t * speed) % 1; if (u <= end) L.push(f(u)); } return L; };
  /* Path of a charged particle: straight, curved between the plates, then straight again. All lengths in scene metres; shift = final height. */
  LAB.bent = (xs, x0, x1, xe, yc, z = 0) => { const L = x1 - x0, D = xe - x1, k = L / 2 + D, y = (x, h) => x <= x0 ? 0 : x <= x1 ? h * (x - x0) * (x - x0) / (2 * L * k) : h * (x - x1 + L / 2) / k; return { y, f: h => u => { const x = xs + (xe - xs) * u; return [x, yc + y(x, h), z]; } }; };
  /* Stand that holds a tube of radius r at height yc */
  LAB.cradle = (b, x, yc, r, z = 0) => { b.add(K.rbox(.12, .022, .24, .009), M.black(), [x, .012, z]).add(K.cyl(.011, .013, yc - r - .02, 20), M.steel(), [x, (yc - r) / 2, z]).add(new T.TorusGeometry(r + .007, .0075, 12, 60), M.shell(0x8d9aa8), [x, yc, z], [0, HP, 0]).add(K.rbox(.034, .034, .05, .008), M.paint(0x1f74d6), [x, yc - r - .018, z]); };
  /* Power supply with a display. Returns the display. */
  LAB.supply = (root, b, x, z, w = .27) => { b.add(K.rbox(w, .17, .19, .016), M.shell(0x5a6b7e), [x, .095, z]).add(K.rbox(w - .014, .152, .012, .006), M.black(), [x, .095, z + .093]).add(K.zcyl(.017, .019, .018, 28), M.steel(), [x + w / 2 - .036, .062, z + .107]).add(K.zcyl(.0085, .0085, .02, 18), M.paint(0xdc143c), [x + w / 2 - .036, .118, z + .106]).add(K.zcyl(.0085, .0085, .02, 18), M.paint(0x1f74d6), [x + w / 2 - .036, .142, z + .106]); const s = K.screen(w - .085, .1, 384); s.position.set(x - .024, .1, z + .1005); root.add(s); return s; };
  LAB.wire = (b, pts, c = 0xb3202f, r = .0052) => b.add(K.tube(pts, r, 60, 10, false, .5), M.satin(c));
  /* Pair of brass plates with holders, gap wide, from x0 to x1 */
  LAB.plates = (b, x0, x1, yc, gap, dz = .09) => { const x = (x0 + x1) / 2; for (const s of [-1, 1]) b.add(K.rbox(x1 - x0, .006, dz, .0025), M.brass(), [x, yc + s * (gap / 2 + .003), 0]).add(K.cyl(.004, .004, .05, 14), M.brass(), [x, yc + s * (gap / 2 + .03), 0]); };
  /* Pair of field coils facing each other across the tube */
  LAB.coils = (b, x, yc, R = .1, dz = .115) => { for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) b.add(new T.TorusGeometry(R + (i % 2) * .006, .0062, 10, 64), M.copper(), [x, yc, s * (dz + i * .0085)]); for (const e of [-.006, .032]) b.add(new T.TorusGeometry(R + .003, .0055, 8, 64), M.black(), [x, yc, s * (dz + e)]); b.add(K.rbox(.05, yc - R - .012, .04, .008), M.shell(0x8d9aa8), [x, (yc - R - .012) / 2, s * (dz + .012)]).add(K.rbox(.12, .02, .07, .008), M.black(), [x, .011, s * (dz + .012)]); } };
  /* Screen texture with a millimetre scale, seen from the front */
  LAB.spotView = (m, y, on, col, max, title) => m.set([y.toFixed(1), on, col, title].join(), (g, w, h) => {
    const cx = w * .5, cy = h * .56, k = h * .38 / max; g.strokeStyle = 'rgba(120,200,240,.2)'; g.lineWidth = 2; for (let i = -max; i <= max; i += 10) { g.beginPath(); g.moveTo(w * .2, cy - i * k); g.lineTo(w * .8, cy - i * k); g.stroke(); g.fillStyle = '#a9c8dc'; g.font = `600 ${h * .058}px system-ui,sans-serif`; g.textAlign = 'right'; g.fillText(LAB.fmt(i, 0), w * .17, cy - i * k + h * .02); }
    g.strokeStyle = 'rgba(230,248,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * .2, cy); g.lineTo(w * .8, cy); g.stroke(); g.textAlign = 'center'; g.fillStyle = '#dff3ff'; g.font = `700 ${h * .068}px system-ui,sans-serif`; g.fillText(title, cx, h * .095); g.textAlign = 'left'; g.fillStyle = '#a9c8dc'; g.font = `600 ${h * .052}px system-ui,sans-serif`; g.fillText('mm', w * .83, cy + h * .02);
    if (on) { const s = g.createRadialGradient(cx, cy - y * k, 0, cx, cy - y * k, h * .1); s.addColorStop(0, '#ffffff'); s.addColorStop(.25, col); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(cx - h * .1, cy - y * k - h * .1, h * .2, h * .2); }
  });
  /* Soft round glow painted on a disc that faces along x. */
  LAB.glowDisc = (root, R, draw, pos) => { const m = K.mesh(new T.CircleGeometry(R, 64), new T.MeshBasicMaterial({ map: K.canvasTex(512, 512, draw), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), pos, [0, HP, 0], false); m.receiveShadow = false; root.add(m); return m; };
})();

/* ===== models/atoms ===== */
/* Shared parts for the atom labs: activity and mission frames, atom models, electron clouds, graphs, spectra and orbital boxes. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, F = LAB.fmt, one = [1, 1, 1], ZERO = [0, 0, 0];
  Object.assign(LAB, { h: 6.626e-34, c: 2.998e8, me: 9.109e-31, mp: 1.673e-27, eV: 1.602e-19, a0: 52.9 });
  LAB.PC = 0xff4a62; LAB.NC = 0xb9c6d2; LAB.EC = 0x4fb0ff;
  LAB.CAM = { target: [0, .37, .04], dir: [.14, .24, 1], w: 2.05, h: .98, wNarrow: 1.66, min: .28, max: 1.5, floor: .08 };
  const sup = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''); LAB.sup = sup;

  /* ---------- one activity ---------- */
  /* cfg.make(s, stage) builds the models and returns sync(), read(), labels and so on.
     cfg.live: 1 = switched on by the student and then follows every control; 2 = always running. */
  LAB.act = (cfg, here = cfg.place || (LAB.PLACE || [])[LAB.tabs.length]) => LAB.tabs.push(Object.assign({ hold: 1.6, note: '' }, cfg, { build() {
    const B = LAB.where(here, cfg.span || 3), s = { scene: B.scene, root: B.root, mirror: B.s0.mirror, cull: B.s0.cull, tmax: 5, ON: .6, k: 0, rows: [], labels: [], tried: '', cam: Object.assign({}, LAB.CAM, B.cam, cfg.cam), clock: () => s.t ? 'on' : 'ready', reset() { s.restart(); if (s.fresh) s.fresh(); }, clear() { s.rows.length = 0; }, manual() { Object.assign(s.P, cfg.start || {}); s.tried = ''; s.k = 0; s.reset(); if (cfg.live === 2) LAB.app.playing = true; }, note(row) { const k = row.join(); s.rows = s.rows.filter(r => r.join() !== k); s.rows.unshift(row); s.rows.length = Math.min(cfg.keep || 6, s.rows.length); } };
    LAB.timed(s, () => { if (s.after) s.after(); }); const st = s.step; s.step = dt => { s.k += dt; st(dt); };
    Object.assign(s, cfg.make(s, B)); if (cfg.live) { const op = s.onParam; LAB.beamRun(s); s.onParam = k => { s.tried = ''; if (op) op(k); if (cfg.live === 2 || s.t) s.wake(); }; }
    const sy = s.sync; s.sync = (...x) => { LAB.endKey = s.done ? '#' : ''; const r = sy.apply(s, x); LAB.endKey = ''; return r; }; // every board is drawn once more when a run ends
    B.b.build(B.g); return s;
  } }));

  /* ---------- five missions ---------- */
  /* missions[n] = { n: title, q: task, use: [controls], set: {start values}, check(P, s) → true or a hint, eff: why it works } */
  LAB.quest = cfg => {
    const Q = cfg.missions, got = new Set(), def = {}; cfg.params.forEach(p => { def[p.key] = p.def === undefined ? '' : p.def; });
    LAB.act(Object.assign({ nav: 'Challenge', startLabel: 'Check', pips: 5, hold: 2.6 }, cfg, {
      params: [{ key: 'm', type: 'choice', label: 'Mission', def: 1, physical: true, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })) }, ...cfg.params.map(p => Object.assign({ physical: true, def: '' }, p, { show: s => Q[s.P.m].use.includes(p.key) })), { key: 'go', type: 'pad', label: 'Continue', options: [{ v: 'next', label: 'Next mission' }] }],
      make(s, B) {
        const o = cfg.make(s, B), rd = o.read, f0 = o.fresh, ns = { tmax: 2.2, clock: () => s.done ? 'checked' : s.t ? 'testing' : 'ready' };
        return Object.assign(ns, o, {
          passed: () => got, M: () => Q[s.P.m], ready: () => s.M().use.every(k => s.P[k] !== ''), fresh() { s.res = null; s.nudge = false; if (f0) f0(); }, load() { Object.assign(s.P, def, s.M().set || {}); s.reset(); }, manual() { s.load(); }, action() { s.P.m = s.P.m % 5 + 1; s.load(); return 'stop'; }, onParam(k) { LAB.app.playing = false; if (k === 'm') s.load(); },
          after() { if (!s.done || s.res) return; s.res = s.M().check(s.P, s); if (s.res === true && LAB.app.mode === 'manual') got.add(s.P.m); },
          read() { const m = s.P.m, q = s.M(); return { r: rd(), verdict: s.nudge ? ['equation', 'Choose first', q.q] : s.res === true ? ['equation rest', `Mission ${m} complete`, q.eff] : s.res ? ['equation', 'Not yet', s.res] : ['equation', `Mission ${m}: ${q.n}`, q.q] }; }
        });
      }
    }));
  };

  /* ---------- models ---------- */
  /* Round projector on the bench. The atom models float above it. */
  LAB.podium = (root, b, x = 0, z = 0, r = .2, top = .62) => {
    b.add(K.lathe([[0, 0], [r * 1.12, 0], [r * 1.12, .012], [r, .034], [r * .9, .04], [0, .04]], 64), M.black(), [x, 0, z]).add(new T.TorusGeometry(r * .95, .004, 8, 80), M.cyan(2.2), [x, .038, z], [HP, 0, 0], one, true).add(K.cyl(r * .55, r * .55, .006, 48), M.steel(), [x, .042, z]).add(K.cyl(r * .3, r * .3, .004, 40), M.cyan(1.2), [x, .046, z], ZERO, one, true);
    const g = new T.CylinderGeometry(r * 1.5, r * .32, top - .05, 48, 1, true), c = g.attributes.position, col = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { const v = c.getY(i) < 0 ? .16 : 0; col.set([v * .3, v * .75, v], i * 3); } g.setAttribute('color', new T.BufferAttribute(col, 3));
    const m = K.mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), [x, .05 + (top - .05) / 2, z], null, false); m.receiveShadow = false; root.add(m); return m;
  };
  /* Dark glass panel behind a floating model, so that small bright parts stand out. No height: a round panel of radius w. */
  LAB.backdrop = (root, b, x, y, w, h, z = -.15) => { const m = new T.MeshStandardMaterial({ color: 0x04101d, roughness: .5, metalness: .2, transparent: true, opacity: .985 }), t = .012; if (h) { root.add(K.mesh(K.rbox(w, h, .01, .005, 1), m, [x, y, z], null, false)); for (const s of [-1, 1]) b.add(K.rbox(w + .02, t, .018, .004), M.frame(0x3a4656), [x, y + s * h / 2, z]).add(K.rbox(t, h + .02, .018, .004), M.frame(0x3a4656), [x + s * w / 2, y, z]).add(K.cyl(.008, .008, y - h / 2, 14), M.steel(), [x + s * w * .36, (y - h / 2) / 2, z]).add(K.cyl(.04, .045, .012, 32), M.black(), [x + s * w * .36, .007, z]); } else { root.add(K.mesh(new T.CylinderGeometry(w, w, .01, 90).rotateX(HP), m, [x, y, z], null, false)); b.add(new T.TorusGeometry(w, .007, 10, 110), M.frame(0x3a4656), [x, y, z]).add(new T.TorusGeometry(w - .011, .0022, 8, 110), M.cyan(1.4), [x, y, z + .006], ZERO, one, true).add(K.cyl(.009, .009, y - w, 14), M.steel(), [x, (y - w) / 2, z]); } };
  const ball = (root, n, r, c, em = .12) => { const m = new T.InstancedMesh(new T.SphereGeometry(r, 26, 18), new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, emissive: c, emissiveIntensity: em }), n), o = new T.Object3D(); m.frustumCulled = false; m.count = 0; root.add(m); m.put = L => { const k = Math.min(n, L.length); for (let i = 0; i < k; i++) { o.position.set(L[i][0], L[i][1], L[i][2]); o.scale.setScalar(L[i][3] === undefined ? 1 : L[i][3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = k; m.instanceMatrix.needsUpdate = true; }; return m; };
  LAB.balls = ball;
  /* Close-packed cluster, nearest places first */
  const PACK = (() => { const L = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) { const x = i + j * .5 + k * .5, y = j * .866 + k * .289, z = k * .8165; L.push([x + .21, y + .13, z + .07]); } return L.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)).slice(0, 240); })();
  /* Nucleus made of protons (red) and neutrons (grey). put(protons, neutrons, centre) */
  LAB.core = (root, r = .014, n = 120) => { const p = ball(root, n, r, LAB.PC), q = ball(root, n, r, LAB.NC); let key = ''; return { p, q, put(Z, N, c, sp = 1) { const k = [Z, N, c, sp].join(); if (k === key) return; key = k; const A = [], B = []; let z = 0; for (let i = 0; i < Z + N; i++) { const v = PACK[i], w = [c[0] + v[0] * r * 1.8 * sp, c[1] + v[1] * r * 1.8 * sp, c[2] + v[2] * r * 1.8 * sp]; if (Math.round((i + 1) * Z / (Z + N)) > z) { z++; A.push(w); } else B.push(w); } p.put(A); q.put(B); } }; };
  /* Electron shells drawn as rings that face the viewer. put([2, 8, 1], angle) */
  LAB.rings = (root, c, radii, col = LAB.EC, er = .0105) => { const mat = new T.MeshBasicMaterial({ color: 0x66c8ff, transparent: true, opacity: .55 }), R = radii.map(r => { const m = K.mesh(new T.TorusGeometry(r, .0017, 8, 110), mat, c, null, false); m.receiveShadow = false; root.add(m); return m; }), e = LAB.swarm(root, 60, er, col, 1.5); return { R, e, put(L, a) { const P = []; R.forEach((m, i) => { m.visible = !!L[i]; for (let k = 0; k < (L[i] || 0); k++) { const w = a * (1.5 / (i + 1)) * (i % 2 ? -1 : 1) + k / L[i] * 2 * Math.PI; P.push([c[0] + radii[i] * Math.cos(w), c[1] + radii[i] * Math.sin(w), c[2]]); } }); e.put(P); } }; };
  /* Wire ring facing the viewer; set(r) changes its size */
  LAB.hoop = (root, c, col = 0x66c8ff, op = .6, th = .0018) => { const m = K.mesh(new T.TorusGeometry(1, 1, 8, 120), new T.MeshBasicMaterial({ color: col, transparent: op < 1, opacity: op }), c, null, false), P = m.geometry.attributes.position, B = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 120; j++) B.push([j / 120 * 2 * Math.PI, i / 8 * 2 * Math.PI]); m.frustumCulled = false; m.receiveShadow = false; root.add(m); let last = -1; m.size = r => { m.visible = r > .001; if (Math.abs(r - last) < 1e-5) return; last = r; B.forEach(([a, b], i) => { const q = r + th * Math.cos(b); P.setXYZ(i, q * Math.cos(a), q * Math.sin(a), th * Math.sin(b)); }); P.needsUpdate = true; }; return m; };
  /* Cloud of dots. set([x, y, z, ...], count, colour or function(i) → [r, g, b]) in metres round the centre */
  LAB.cloud = (root, n, size, c) => {
    const g = new T.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 3), tx = K.once('dot', () => K.canvasTex(64, 64, (q, w) => { const r = q.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, w, w); }));
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); const m = new T.Points(g, new T.PointsMaterial({ size, map: tx, vertexColors: true, transparent: true, depthWrite: false, alphaTest: .05, opacity: .9 })); m.position.set(...c); m.frustumCulled = false; root.add(m); g.setDrawRange(0, 0);
    m.fill = (L, col) => { const k = Math.min(n, L.length / 3); for (let i = 0; i < k * 3; i++) P[i] = L[i]; for (let i = 0; i < k; i++) { const q = col(i); C[3 * i] = q[0]; C[3 * i + 1] = q[1]; C[3 * i + 2] = q[2]; } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; }; m.show = k => g.setDrawRange(0, Math.max(0, Math.min(n, k | 0))); return m;
  };

  /* ---------- light ---------- */
  /* Screen colour of light with a wavelength in nm */
  LAB.nm = l => { let r = 0, g = 0, b = 0; if (l < 380) return 0x7f5cff; if (l > 750) return 0x8a1c1c; if (l < 440) { r = (440 - l) / 60 * .75; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1; const f = l < 420 ? .55 + .45 * (l - 380) / 40 : l > 700 ? .5 + .5 * (750 - l) / 50 : 1; return [r, g, b].reduce((s, v) => s * 256 + Math.round(255 * Math.pow(v * f, .8)), 0); };
  LAB.css = h => '#' + h.toString(16).padStart(6, '0');
  LAB.lightName = l => l < .01 ? 'gamma ray' : l < 10 ? 'X-ray' : l < 380 ? 'ultraviolet' : l < 435 ? 'violet' : l < 495 ? 'blue' : l < 570 ? 'green' : l < 590 ? 'yellow' : l < 620 ? 'orange' : l <= 750 ? 'red' : 'infrared';
  /* Wavy line of light from p to q, updated every frame. amp and wave are in metres. */
  LAB.wavy = (root, col, r = .003) => { const ray = LAB.ray(root, col, r, 3, .18); return { ray, tint: ray.tint, put(p, q, wave, amp, ph, end = 1) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L; ray.put(u => { const w = amp * Math.sin(2 * Math.PI * (u * L / wave - ph)) * Math.min(1, u * 8, (1.0001 - u) * 8); return [p[0] + ux * u * L - uy * w, p[1] + uy * u * L + ux * w, p[2] + (q[2] - p[2]) * u]; }, end); } }; };

  /* ---------- drawn screens ---------- */
  const font = (g, h, s, k = 600) => { g.font = `${k} ${h * s}px system-ui,sans-serif`; };
  /* Graph. o = { title, x: [min, max, name, ticks], y: [...], lines: [[points, colour, width, dash]], pts: [[x, y, colour]], bars: [[x, y, colour, half width]], text: [[x, y, words, colour]] } */
  LAB.graph = (m, key, o) => m.set(key, (g, w, h) => {
    const L = w * .13, R = w * .96, t = h * .16, B = h * .78, X = v => L + (v - o.x[0]) / (o.x[1] - o.x[0]) * (R - L), Y = v => B - (v - o.y[0]) / (o.y[1] - o.y[0]) * (B - t);
    g.textAlign = 'center'; g.fillStyle = '#dff3ff'; font(g, h, .07, 700); g.fillText(o.title, w / 2, h * .1); g.lineWidth = 2; g.fillStyle = '#a9c8dc'; font(g, h, .052);
    for (const v of o.x[3]) { g.strokeStyle = 'rgba(120,200,240,.16)'; g.beginPath(); g.moveTo(X(v), t); g.lineTo(X(v), B); g.stroke(); g.fillText(String(v).replace('-', '−'), X(v), B + h * .07); } g.textAlign = 'right'; for (const v of o.y[3]) { g.strokeStyle = 'rgba(120,200,240,.16)'; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(R, Y(v)); g.stroke(); g.fillText(String(v).replace('-', '−'), L - w * .012, Y(v) + h * .018); }
    g.strokeStyle = '#9fd4ec'; g.lineWidth = 3; g.beginPath(); g.moveTo(L, t); g.lineTo(L, B); g.lineTo(R, B); g.stroke(); g.textAlign = 'center'; font(g, h, .055, 700); g.fillStyle = '#cfe9f7'; g.fillText(o.x[2], (L + R) / 2, h * .955); g.textAlign = 'left'; g.fillText(o.y[2], L + w * .01, t - h * .015);
    g.save(); g.beginPath(); g.rect(L, t - 4, R - L + 6, B - t + 6); g.clip();
    for (const [x, y, c, d] of o.bars || []) { g.fillStyle = c; g.fillRect(X(x - d), Y(y), X(x + d) - X(x - d), B - Y(y)); }
    for (const [p, c, lw, dash] of o.lines || []) { g.strokeStyle = c; g.lineWidth = lw || 4; g.setLineDash(dash || []); g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke(); } g.setLineDash([]);
    for (const [x, y, c] of o.pts || []) { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), h * .024, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } g.restore();
    for (const [x, y, s, c, al] of o.text || []) { g.fillStyle = c; g.textAlign = al || 'left'; font(g, h, .056, 700); g.fillText(s, X(x), Y(y)); }
  });
  /* Spectrum seen in a spectroscope. o = { title, lines: [[nm, strength]], band: continuous, dark: lines are missing, mark: nm } */
  LAB.spectrum = (m, key, o) => m.set(key, (g, w, h) => {
    const a = o.from || 380, z = o.to || 720, X = l => w * .04 + (l - a) / (z - a) * w * .92, t = h * .2, b = h * .72; g.textAlign = 'center'; g.fillStyle = '#dff3ff'; font(g, h, .085, 700); g.fillText(o.title, w / 2, h * .125); g.fillStyle = '#000'; g.fillRect(w * .04, t, w * .92, b - t);
    if (o.band) for (let x = X(Math.max(a, 380)); x < X(Math.min(z, 750)); x += 2) { const l = a + (x - w * .04) / (w * .92) * (z - a); g.fillStyle = LAB.css(LAB.nm(l)); g.fillRect(x, t, 2.5, b - t); }
    for (const [l, q] of o.lines || []) { if (l < a || l > z) continue; const x = X(l); if (o.dark) { g.fillStyle = `rgba(0,0,0,${.55 + .45 * q})`; g.fillRect(x - w * .003, t, w * .006, b - t); continue; } const c = LAB.css(l < 380 ? 0x8f74ff : LAB.nm(l)), k = g.createLinearGradient(x - w * .012, 0, x + w * .012, 0); k.addColorStop(0, 'rgba(0,0,0,0)'); k.addColorStop(.5, c); k.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .3 + .7 * q; g.fillStyle = k; g.fillRect(x - w * .012, t, w * .024, b - t); g.fillStyle = c; g.fillRect(x - w * .0028, t, w * .0056, b - t); g.globalAlpha = 1; }
    font(g, h, .07); g.fillStyle = '#a9c8dc'; const st = z - a > 500 ? 200 : 50; for (let l = Math.ceil(a / st) * st; l <= z; l += st) { g.fillRect(X(l) - 1, b, 2, h * .035); g.fillText(l, X(l), b + h * .115); } g.fillText('wavelength in nm', w / 2, h * .955); if (o.mark) { g.fillStyle = '#ffd46a'; const x = X(o.mark); g.beginPath(); g.moveTo(x, t + 2); g.lineTo(x - h * .035, t - h * .055); g.lineTo(x + h * .035, t - h * .055); g.fill(); }
  });

  /* ---------- orbitals ---------- */
  /* Hydrogen-like wave functions, distances in Bohr radii. Only the shape matters, so the constants are left out. */
  const RAD = { '1s': r => Math.exp(-r), '2s': r => (2 - r) * Math.exp(-r / 2) * .177, '3s': r => (27 - 18 * r + 2 * r * r) * Math.exp(-r / 3) * .00712, '2p': r => r * Math.exp(-r / 2) * .102, '3p': r => r * (6 - r) * Math.exp(-r / 3) * .0157, '3d': r => r * r * Math.exp(-r / 3) * .00702 };
  const S3 = Math.sqrt(3), ANG = { s: () => 1, px: (x, y, z) => S3 * x, py: (x, y, z) => S3 * y, pz: (x, y, z) => S3 * z, dxy: (x, y, z) => 3.873 * x * y, dyz: (x, y, z) => 3.873 * y * z, dxz: (x, y, z) => 3.873 * x * z, dx2: (x, y, z) => 1.936 * (x * x - y * y), dz2: (x, y, z) => 1.118 * (3 * z * z - 1) };
  LAB.psi = (n, a) => { const R = RAD[n + a[0]], Y = ANG[a]; return (x, y, z) => { const r = Math.hypot(x, y, z) || 1e-6; return R(r) * Y(x / r, y / r, z / r); }; };
  LAB.radial = RAD;
  /* Dots taken at random with the chance |ψ|². Returns positions in Bohr radii and the sign of ψ. */
  LAB.sample = (n, a, count, seed = 5) => K.once(['smp', n, a, count, seed].join(), () => {
    const rnd = K.rng(seed), f = RAD[n + a[0]], Y = ANG[a], top = n * n * 3 + 8, NN = 900, cum = [0]; for (let i = 1; i <= NN; i++) { const r = top * (i - .5) / NN; cum.push(cum[i - 1] + r * r * f(r) ** 2); } const tot = cum[NN], P = new Float32Array(count * 3), sg = new Int8Array(count), R = new Float32Array(count), mx = a[0] === 's' ? 1 : a[0] === 'p' ? 3 : a === 'dz2' ? 5 : 3.75;
    for (let i = 0; i < count; i++) { const u = rnd() * tot; let lo = 0, hi = NN; while (hi - lo > 1) { const q = lo + hi >> 1; if (cum[q] < u) lo = q; else hi = q; } const r = top * (lo + rnd()) / NN; let x, y, z, v; do { z = 2 * rnd() - 1; const p = 2 * Math.PI * rnd(), q = Math.sqrt(1 - z * z); x = q * Math.cos(p); y = q * Math.sin(p); v = Y(x, y, z); } while (rnd() * mx > v * v); P.set([x * r, y * r, z * r], i * 3); sg[i] = f(r) * v < 0 ? -1 : 1; R[i] = r; } return { P, sg, R };
  });
  /* Smooth surface of an orbital that holds most of the electron. z points up in the scene. */
  LAB.lobes = (root, n, a, scale, iso, res = 44) => { const m = lobe(n, a, scale, iso, res).clone(); root.add(m); return m; };
  const lobe = (n, a, scale, iso, res) => K.once(['lobe', n, a, scale, iso].join(), () => {
    const f = LAB.psi(n, a), g = new T.Group(), L = (n * n * 1.5 + 5) * scale, h = 2 * L / res; for (const s of [1, -1]) { const geo = LAB.sdf.mesh((x, y, z) => (iso - s * f(x / scale, -z / scale, y / scale)) * 1e-3 / iso, [-L, -L, -L], [L, L, L], h); if (!geo.attributes.position.count) continue; const m = K.mesh(geo, new T.MeshPhysicalMaterial({ color: s > 0 ? 0xffa51e : 0x3a8fff, roughness: .28, clearcoat: .9, transparent: true, opacity: .9, side: T.FrontSide, emissive: s > 0 ? 0x6b3a00 : 0x062a66, emissiveIntensity: .5 }), null, null, false); g.add(m); } return g;
  });

  /* ---------- orbital boxes ---------- */
  /* The order of filling, with the number of boxes in each subshell */
  LAB.SUB = [['1s', 1], ['2s', 1], ['2p', 3], ['3s', 1], ['3p', 3], ['4s', 1], ['3d', 5], ['4p', 3]];
  LAB.EL = ' H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' ');
  LAB.NAME = ',Hydrogen,Helium,Lithium,Beryllium,Boron,Carbon,Nitrogen,Oxygen,Fluorine,Neon,Sodium,Magnesium,Aluminium,Silicon,Phosphorus,Sulphur,Chlorine,Argon,Potassium,Calcium,Scandium,Titanium,Vanadium,Chromium,Manganese,Iron,Cobalt,Nickel,Copper,Zinc,Gallium,Germanium,Arsenic,Selenium,Bromine,Krypton'.split(',');
  /* Electrons in each subshell of a neutral atom in its ground state. rule = true gives the plain filling order (no exceptions). */
  LAB.fill = (Z, rule) => { const o = {}; let e = Z; for (const [n, k] of LAB.SUB) { const q = Math.min(e, 2 * k); if (q > 0) o[n] = q; e -= q; } if (!rule && Z === 24) { o['4s'] = 1; o['3d'] = 5; } if (!rule && Z === 29) { o['4s'] = 1; o['3d'] = 10; } return o; };
  /* Boxes for q electrons in k orbitals by Hund's rule: [[1], [1, -1], ...] */
  LAB.hund = (q, k) => Array.from({ length: k }, (_, i) => (q > i ? [1] : []).concat(q > k + i ? [-1] : []));
  const ORD = ['1s', '2s', '2p', '3s', '3p', '3d', '4s', '4p'];
  LAB.conf = (o, core) => { let L = ORD.filter(k => o[k]), pre = ''; if (core) for (const [s, c] of [['Ar', { '1s': 2, '2s': 2, '2p': 6, '3s': 2, '3p': 6 }], ['Ne', { '1s': 2, '2s': 2, '2p': 6 }], ['He', { '1s': 2 }]]) if (Object.keys(c).every(k => o[k] === c[k]) && L.length > Object.keys(c).length) { pre = `[${s}] `; L = L.filter(k => !c[k]); break; } return pre + L.map(k => k + sup(o[k])).join(' '); };
  LAB.lone = o => Object.entries(o).reduce((s, [k, q]) => { const n = LAB.SUB.find(x => x[0] === k)[1]; return s + (q > n ? 2 * n - q : q); }, 0);
  /* Rack of orbital boxes standing on the bench: higher boxes have more energy. put({ '1s': [[1, -1]], ... }, lit) */
  LAB.rack = (root, b, x0, z, subs = LAB.SUB, o = {}) => {
    const W = o.box || .108, gap = .008, AS = Math.min(2.4, W / .076), TS = Math.min(1.7, W / .1), Y = o.y || { '1s': .09, '2s': .23, '2p': .3, '3s': .42, '3p': .49, '4s': .61, '3d': .68, '4p': .81 }, XX = Object.assign({ '1s': 0, '2s': 0, '2p': .24, '3s': 0, '3p': .24, '4s': 0, '3d': .72, '4p': .24 }, o.x), sp = {}, arrow = (c) => { const pts = [[0, -.026], [.0042, -.026], [.0042, .006], [.0125, .006], [0, .028]], m = new T.InstancedMesh(K.lathe(pts, 18), new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .4 }), 40); m.frustumCulled = false; m.count = 0; root.add(m); return m; }, up = arrow(0xffa51e), dn = arrow(0x3f9dff), ob = new T.Object3D(), cell = {}, base = new T.MeshStandardMaterial({ color: 0x0b1c2e, roughness: .5, metalness: .2 });
    for (const [n, k] of subs) { const y = Y[n], x1 = x0 + XX[n]; sp[n] = []; cell[n] = []; for (let i = 0; i < k; i++) { const x = x1 + i * (W + gap); b.add(K.rbox(W, W * .92, .014, .006, 1), M.shell(0x8fa3b6), [x, y, z - .012]); const m = K.mesh(K.rbox(W - .012, W * .92 - .012, .012, .004, 1), base.clone(), [x, y, z - .007], null, false); root.add(m); cell[n].push(m); sp[n].push([x, y]); }
      const t = K.mesh(new T.PlaneGeometry(.1 * TS, .05 * TS), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: K.canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.font = `800 ${h * .84}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillText(n, w / 2, h * .78); }) }), [x1 - W / 2 - .05 * TS, y, z + .002], null, false); t.receiveShadow = false; t.renderOrder = 5; root.add(t); }
    return { sp, cell, put(q, lit, bad) { let u = 0, d = 0; for (const n in sp) sp[n].forEach(([x, y], i) => { const e = (q[n] || [])[i] || []; cell[n][i].material.color.setHex(bad === n ? 0x6b1526 : lit === n || lit === n + i ? 0x0d5a86 : 0x0b1c2e); e.forEach((v, j) => { const g = v > 0 ? up : dn; ob.position.set(x + (e.length > 1 ? (j - .5) * W * .4 : 0), y, z + .012); ob.scale.setScalar(AS); ob.rotation.set(0, 0, v > 0 ? 0 : Math.PI); ob.updateMatrix(); g.setMatrixAt(v > 0 ? u++ : d++, ob.matrix); }); }); up.count = u; dn.count = d; up.instanceMatrix.needsUpdate = dn.instanceMatrix.needsUpdate = true; } };
  };
  /* Boxes of a whole atom from its configuration */
  LAB.boxesOf = o => { const r = {}; for (const [n, k] of LAB.SUB) r[n] = LAB.hund(o[n] || 0, k); return r; };
  /* Lamp housing that shines along +x */
  LAB.lamp = (b, x, y, z = 0) => { b.add(K.xlathe([[0, -.12], [.05, -.12], [.06, -.105], [.06, .04], [.05, .06], [.024, .07], [.024, .1], [.018, .1], [.018, .06], [0, .06]], 44), M.shell(0xe6edf2), [x, y, z]).add(new T.TorusGeometry(.0605, .004, 8, 50), M.paint(0x1f74d6), [x - .06, y, z], [0, HP, 0]).add(K.cyl(.01, .012, y - .05, 18), M.steel(), [x - .03, (y - .05) / 2, z]).add(K.rbox(.13, .02, .13, .008), M.black(), [x - .03, .011, z]); };
})();

/* ===== models/places ===== */
/* Where a scene happens. Bench experiments stay in the laboratory; everything else stands in a place that fits it:
   stage (open platform for models, cards and boards), mountain, river, farm, plant, track, kitchen. The ground or table top is y = 0. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, bench = LAB.bench, rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const sm = u => u * u * (3 - 2 * u), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j), h = (p, q) => rnd(p * 1.37 + q * 57.31, 3); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; };
  const fbm = (x, y, n = 4) => { let v = 0, a = .5; for (let i = 0; i < n; i++) { v += a * noise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return v; }, ridge = (x, y, n = 5) => { let v = 0, a = .5; for (let i = 0; i < n; i++) { const q = 1 - Math.abs(2 * noise(x, y) - 1); v += a * q * q; x = x * 2.07 + 5.3; y = y * 2.07 + 1.9; a *= .5; } return v; };
  LAB.noise = { noise, fbm, ridge };
  /* Land from a height function. colour(x, z, height, steepness) */
  LAB.land = (x0, x1, z0, z1, nx, nz, h, colour, o = {}) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0, nx, nz).rotateX(-HP), p = g.attributes.position, c = new Float32Array(p.count * 3), C = new T.Color(), e = (x1 - x0) / nx; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, z = p.getZ(i) + (z0 + z1) / 2, y = h(x, z), s = Math.hypot(h(x + e, z) - y, h(x, z + e) - y) / e; p.setXYZ(i, x, y, z); C.setHex(colour(x, z, y, s)); c[3 * i] = C.r; c[3 * i + 1] = C.g; c[3 * i + 2] = C.b; } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .96, metalness: 0, envMapIntensity: .25 }, o))); m.receiveShadow = true; return m; };
  /* Sky with soft clouds, drawn once */
  const sky = (top, low, cloud = .8, seed = 1) => { const t = K.canvasTex(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(.5, low); g.addColorStop(1, low); c.fillStyle = g; c.fillRect(0, 0, w, h); if (cloud) for (let i = 0; i < 26; i++) { const x = rnd(i, seed) * w, y = h * (.3 + .17 * rnd(i, seed + 1)), s = 14 + 34 * rnd(i, seed + 2) * (1.3 - y / h); for (let k = 0; k < 16; k++) { const px = x + (rnd(i * 31 + k, 4) - .5) * s * 5, py = y + (rnd(i * 31 + k, 5) - .5) * s * .7, r = s * (.35 + .6 * rnd(i * 31 + k, 6)), q = c.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(255,255,255,${.2 * cloud})`); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; for (const d of [-w, 0, w]) { c.setTransform(1, 0, 0, 1, d, 0); c.fillRect(px - r, py - r, 2 * r, 2 * r); } c.setTransform(1, 0, 0, 1, 0, 0); } } }); const m = new T.Mesh(new T.SphereGeometry(70, 40, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.rotation.y = 2.2; return m; };
  /* Many equal things in one draw call. L = [[x, y, z, size, turn, colour?]] */
  const many = (g, m, L, shadow = true) => { const I = new T.InstancedMesh(g, m, L.length), o = new T.Object3D(), c = new T.Color(); L.forEach(([x, y, z, s, a = 0, col], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = a; o.updateMatrix(); I.setMatrixAt(i, o.matrix); if (col !== undefined) I.setColorAt(i, c.setHex(col)); }); I.castShadow = shadow; I.receiveShadow = true; I.frustumCulled = false; return I; };
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, metalness: 0, envMapIntensity: .3 }, o)), merge = L => { const n = L.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3); let k = 0; L.forEach(g => { P.set(g.attributes.position.array, k); N.set(g.attributes.normal.array, k); k += g.attributes.position.array.length; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g; };
  const pine = () => merge([[.34, .5, .38], [.27, .46, .62], [.18, .42, .86]].map(([r, h, y]) => new T.ConeGeometry(r, h, 9).translate(0, y, 0).toNonIndexed())), leafy = () => merge([[0, .78, 0, .34], [.22, .66, .06, .24], [-.22, .68, -.04, .25], [.03, .66, .22, .24], [0, 1, 0, .24]].map(([x, y, z, r]) => new T.IcosahedronGeometry(r, 1).translate(x, y, z).toNonIndexed())), trunk = () => new T.CylinderGeometry(.035, .05, .5, 8).translate(0, .22, 0);
  const wood = (root, kind, L) => { const C = kind === 'pine' ? [0x1c4a2a, 0x245a30, 0x173f27] : [0x3a7a2c, 0x4a8a30, 0x2f6c2a]; root.add(many(kind === 'pine' ? pine() : leafy(), std(0xffffff, { flatShading: true }), L.map((q, i) => [...q.slice(0, 4), q[4] || i, C[i % 3]])), many(trunk(), std(0x4a3222), L, false)); };
  LAB.wood = wood;
  const day = (S, span, o = {}) => { S.scene.fog = new T.Fog(o.fog || 0xa8cbe6, o.near || 9, o.far || 60); S.scene.background = new T.Color(o.fog || 0xa8cbe6); S.scene.traverse(q => { if (q.isHemisphereLight) { q.color.setHex(o.up || 0xbfe0ff); q.groundColor.setHex(o.down || 0x5a6a48); q.intensity = o.hemi || .62; } if (q.isDirectionalLight) { if (q.castShadow) { q.color.setHex(o.sun || 0xfff0d2); q.intensity = o.key || 1.5; } else q.intensity = .18; } }); };
  const scene = (span, o) => { const S = LAB.engine.stage(span), g = new T.Group(); S.root.add(g); return { scene: S.scene, root: S.root, s0: { root: S.root }, g, b: new K.Batch(), S }; };
  /* Table of planks with its top at y = 0 */
  const table = (root, L, D, h, c = 0x8a5a32) => { const b = new K.Batch(), n = 5, m = std(c, { roughness: .7 }), m2 = std(0x7a4c28, { roughness: .75 }); for (let i = 0; i < n; i++) b.add(K.rbox(L, .04, D / n - .008, .006, 1), i % 2 ? m : m2, [0, -.021, (i + .5 - n / 2) * D / n]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(K.rbox(.07, h, .07, .008, 1), m2, [x * (L / 2 - .12), -.04 - h / 2, z * (D / 2 - .1)]); b.build(root); };
  const P = {
    stage(span) { const B = scene(span), { root, S } = B, W = K.canvasTex(512, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#04101e'); g.addColorStop(.36, '#0a2036'); g.addColorStop(.52, '#143a58'); g.addColorStop(.6, '#0a1f34'); g.addColorStop(1, '#030a14'); c.fillStyle = g; c.fillRect(0, 0, w, h); }), dome = new T.Mesh(new T.SphereGeometry(60, 32, 20), new T.MeshBasicMaterial({ map: W, side: T.BackSide, depthWrite: false, fog: false })), glow = K.canvasTex(512, 512, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(70,130,180,.55)'); g.addColorStop(.45, 'rgba(34,74,112,.4)'); g.addColorStop(1, 'rgba(6,18,32,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }); dome.renderOrder = -10; S.scene.background = new T.Color(0x04101e); root.add(dome);
      const top = new T.Mesh(new T.CircleGeometry(1.5, 96).rotateX(-HP), LAB.engine.polished(new T.MeshStandardMaterial({ color: 0x16283a, roughness: .35, metalness: .2, envMapIntensity: .35 }), .3)); top.position.y = -.0048; top.receiveShadow = true; const base = K.mesh(new T.CylinderGeometry(1.5, 1.56, .07, 96, 1, true), M.shell(0x2a4258), [0, -.04, 0]), rim = K.mesh(new T.TorusGeometry(1.5, .005, 10, 160).rotateX(HP), M.cyan(1.5), [0, -.004, 0], null, false), pool = K.mesh(new T.PlaneGeometry(9, 9).rotateX(-HP), new T.MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false }), [0, -.08, 0], null, false); root.add(top, base, rim, pool); B.s0.mirror = { y: -.005, hide: [top, base, rim, pool, dome] }; return B; },
    mountain(span) { const B = scene(span), { root, S } = B; day(S, span, { near: 6, far: 48, fog: 0x8fbfe6 }); B.cam = { dir: [.12, .11, 1] };
      const far = (x, z) => { const d = Math.max(0, Math.min(1, (-z - 7) / 7)), e = 1 - Math.max(0, (-z - 22) / 14); return d * e * (.8 + 3.7 * ridge(x * .085 + 4, z * .085) * (.5 + .7 * noise(x * .06, 2))) - .4; }, near = (x, z) => .05 * (fbm(x * .5, z * .5) - .5) * Math.min(1, Math.hypot(x, z) / 1.4) - .012;
      root.add(sky('#1f6fc8', '#8cc4f0', .9, 2), LAB.land(-34, 34, -36, -6, 110, 48, far, (x, z, y, s) => { const n = noise(x * 1.3, z * 1.3) * .8; return y > 1.95 + n * .7 - s * .3 ? 0xf2f7fc : y > .95 + n * .7 || s > 1.0 ? (n > .4 ? 0x5a5f66 : 0x4c5058) : n > .4 ? 0x2e5a2e : 0x376a34; }, { flatShading: true }), LAB.land(-16, 16, -12, 5, 90, 50, near, (x, z) => { const n = fbm(x * 1.7, z * 1.7); return n > .52 ? 0x5c9038 : n > .42 ? 0x4c8030 : 0x3f7230; }));
      const L = []; for (let i = 0; i < 240; i++) { const a = rnd(i, 1), x = (rnd(i, 2) - .5) * 17, z = -1.3 - 7.5 * a; if (Math.abs(x) < .9 && z > -2.4) continue; L.push([x, near(x, z) - .02, z, .16 + .2 * rnd(i, 3), i]); } wood(root, 'pine', L); return B; },
    river(span) { const B = scene(span), { root, S } = B, G = -.72; day(S, span, { near: 8, far: 50, fog: 0xb4d6ea }); B.cam = { dir: [.14, .15, 1] }; table(root, 2.5, .95, .68);
      const bed = (x, z) => { const m = -3.6 + .7 * Math.sin(x * .28), d = Math.abs(z - m), f = Math.min(1, Math.max(0, (d - 1.15) / .8)); return G - .28 * (1 - f * f * (3 - 2 * f)) + .1 * f * (fbm(x * .6, z * .6) - .45) + (z < -6 ? (-z - 6) * .1 * fbm(x * .15, z * .15) * 2 : 0); };
      root.add(sky('#3a8ad6', '#cfe8f6', .8, 5), LAB.land(-26, 26, -30, 5, 130, 96, bed, (x, z, y) => { const n = fbm(x * 1.5, z * 1.5); return y < G - .1 ? 0x8a7a52 : n > .5 ? 0x5f9a3c : 0x4a8234; })); const w = new T.Mesh(new T.PlaneGeometry(52, 5, 1, 1).rotateX(-HP), new T.MeshPhysicalMaterial({ color: 0x2f7fa8, roughness: .12, metalness: .1, transparent: true, opacity: .86, envMapIntensity: 1.3 })); w.position.set(0, G - .12, -3.6); root.add(w);
      const L = []; for (let i = 0; i < 90; i++) { const x = (rnd(i, 1) - .5) * 30, z = -6.2 - 9 * rnd(i, 2); L.push([x, bed(x, z) - .03, z, .9 + .9 * rnd(i, 3), i]); } wood(root, 'leaf', L); root.add(many(new T.DodecahedronGeometry(.16, 0), std(0x8f9498, { flatShading: true }), Array.from({ length: 34 }, (_, i) => { const x = (rnd(i, 7) - .5) * 14, z = -3.6 + .7 * Math.sin(x * .28) + (i % 2 ? 1.35 : -1.4); return [x, bed(x, z) + .02, z, .5 + rnd(i, 8), i]; }))); return B; },
    farm(span) { const B = scene(span), { root, S } = B; day(S, span, { near: 7, far: 46, fog: 0xc2dcea }); B.cam = { dir: [.14, .15, 1] };
      const h = (x, z) => (z < -8 ? (-z - 8) * .12 * fbm(x * .12, z * .12) * 2 : 0) + (z > -8 ? .035 * Math.sin(x * 9) * Math.min(1, Math.max(0, (-z - .75) / .4)) : 0) - .012; root.add(sky('#3f90da', '#dcecf4', .7, 8), LAB.land(-24, 24, -30, 4, 300, 70, h, (x, z, y) => z < -7.5 ? fbm(x, z) > .47 ? 0x76a040 : 0x5a8a36 : fbm(x * 3, z * 3) > .5 ? 0x6a4a30 : 0x5a3d28));
      const leaf = merge([0, 1, 2, 3, 4].map(i => new T.ConeGeometry(.035, .3, 5).translate(0, .15, 0).rotateZ(.5).rotateY(i * 1.257).toNonIndexed())), L = []; for (let r = -16; r <= 16; r++) for (let k = 0; k < 12; k++) { const x = r * .698 + .175, z = -1.35 - k * .5 - .1 * rnd(r + 20, k); L.push([x, h(x, z), z, .8 + .4 * rnd(r, k + 3), k + r, k % 2 ? 0x4e9a34 : 0x3f8a2e]); } root.add(many(leaf, std(0xffffff), L)); const W = []; for (let i = 0; i < 60; i++) { const x = (rnd(i, 1) - .5) * 32, z = -9 - 8 * rnd(i, 2); W.push([x, h(x, z), z, .9 + .7 * rnd(i, 3), i]); } wood(root, 'leaf', W); const b = new K.Batch(); b.add(K.box(1.7, .9, 1.1), std(0x9a3626), [3.2, .45, -8]).add(new T.CylinderGeometry(.001, 1.12, .6, 4).rotateY(Math.PI / 4), std(0x4a4e54), [3.2, 1.2, -8]).add(K.box(.4, .6, .02), std(0xf0ece0), [3.2, .3, -7.44]).add(K.cyl(.34, .34, 1.7, 28), std(0xb8c0c6, { metalness: .4, roughness: .5 }), [4.6, .85, -8.2]).add(new T.SphereGeometry(.34, 24, 12, 0, 6.3, 0, HP), std(0xa8b2ba, { metalness: .4, roughness: .5 }), [4.6, 1.7, -8.2]); b.build(root); return B; },
    plant(span) { const B = scene(span), { root, S } = B; day(S, span, { near: 10, far: 60, fog: 0xa4c4da, hemi: .5, key: 1.25, down: 0x55585c }); B.cam = { dir: [.14, .11, 1] }; root.add(sky('#2f78bc', '#b4d4ea', .9, 11)); const g = K.mesh(new T.PlaneGeometry(80, 60).rotateX(-HP), std(0x5c6468), [0, -.012, -18]); g.receiveShadow = true; root.add(g); const b = new K.Batch(), st = std(0xb8c2ca, { metalness: .55, roughness: .4, envMapIntensity: .8 }), pale = std(0xd9dee0, { metalness: .15, roughness: .5 }), red = std(0xb8402c), dk = std(0x4c565e, { metalness: .4, roughness: .6 }), yl = std(0xd8a21c);
      [[-3.7, -6.5, .34, 3.1], [-2.7, -7.3, .26, 3.9], [2.5, -7.4, .3, 4.1], [3.5, -6.6, .4, 2.7], [6.4, -9, .36, 4], [-6.4, -9, .4, 3.4]].forEach(([x, z, r, h], i) => { b.add(K.cyl(r, r, h, 32), i % 2 ? pale : st, [x, h / 2, z]).add(new T.SphereGeometry(r, 28, 12, 0, 6.3, 0, HP), i % 2 ? pale : st, [x, h, z]); for (let k = 1; k < 5; k++) b.add(new T.TorusGeometry(r + .06, .018, 8, 40).rotateX(HP), yl, [x, h * k / 5, z]).add(K.cyl(r + .07, r + .07, .02, 32), dk, [x, h * k / 5 - .06, z]); });
      for (const [x, z, r] of [[-1, -8.6, .85], [1.05, -9.2, .85]]) { b.add(new T.SphereGeometry(r, 40, 28), pale, [x, r + .45, z]); for (let k = 0; k < 8; k++) b.add(K.cyl(.035, .035, r + .4, 8), dk, [x + r * .86 * Math.cos(k * .785), (r + .4) / 2, z + r * .86 * Math.sin(k * .785)]); }
      for (const x of [-8.4, 8.6]) { b.add(K.cyl(.13, .22, 6.4, 20), pale, [x, 3.2, -13]); for (const y of [4.6, 5.5]) b.add(K.cyl(.165, .17, .4, 20), red, [x, y, -13]); } for (let k = 0; k < 3; k++) b.add(K.cyl(.045, .045, 17, 12).rotateZ(HP), [st, yl, red][k], [0, .7 + k * .11, -5.4 - k * .02]); for (let x = -8; x <= 8; x += 2) b.add(K.box(.07, 1.02, .07), dk, [x, .51, -5.5]).add(K.box(.07, .05, .4), dk, [x, .62, -5.5]); b.add(K.box(3, 1.1, 1.4), std(0x9fb0ba), [-5.6, .55, -5.9]).add(K.box(2.4, 1.3, 1.4), std(0xa8b4b6), [5.8, .65, -5.7]); for (let i = 0; i < 5; i++) b.add(K.box(.32, .26, .02), dk, [-6.7 + i * .55, .72, -5.19]); for (let i = -9; i <= 9; i++) b.add(new T.PlaneGeometry(.018, 9).rotateX(-HP), dk, [i * 1.2 + .5, -.008, -1.8]); for (let i = 0; i < 6; i++) b.add(new T.PlaneGeometry(24, .018).rotateX(-HP), dk, [0, -.008, 1.8 - i * 1.2]); b.add(new T.PlaneGeometry(24, .07).rotateX(-HP), yl, [0, -.004, -1.05]).add(new T.PlaneGeometry(24, .07).rotateX(-HP), yl, [0, -.004, -4.6]); for (let i = 0; i < 7; i++) b.add(K.cyl(.09, .09, .26, 24), [std(0x2f6fb0), red, std(0x3a8a4a)][i % 3], [-2.9 + .21 * (i % 4) + (i > 3 ? 4.9 : 0), .13, -3.4 - .22 * (i % 2)]); b.build(root); return B; },
    track(span) { const B = scene(span), { root, S } = B; day(S, span, { near: 9, far: 50, fog: 0xb6d8ee }); B.cam = { dir: [.14, .13, 1] }; root.add(sky('#2f86d8', '#cfe8f6', .8, 14)); const g = K.mesh(new T.PlaneGeometry(80, 60).rotateX(-HP), std(0x4c8a34), [0, -.03, -18]); root.add(g); const b = new K.Batch(), tr = std(0xa8452e), wh = std(0xf2f2ee); b.add(new T.PlaneGeometry(50, 5.2).rotateX(-HP), tr, [0, -.012, -1.4]); for (let i = 0; i < 6; i++) b.add(new T.PlaneGeometry(50, .03).rotateX(-HP), wh, [0, -.006, 1.1 - i * 1.02]); for (let i = 0; i < 5; i++) b.add(K.box(16, .32, .6), std(0x9aa4ac), [0, .16 + i * .32, -9.4 - i * .6]); for (let i = 0; i < 5; i++) for (let k = 0; k < 30; k++) if (rnd(i * 40 + k, 2) > .25) b.add(K.rbox(.3, .2, .2, .04, 1), std([0x2f6fd0, 0xd0403a, 0xe8b020, 0xf0f0f0][(k + i) % 4]), [-7.6 + k * .52, .42 + i * .32, -9.35 - i * .6]); b.build(root); const W = []; for (let i = 0; i < 70; i++) { const x = (rnd(i, 1) - .5) * 40; W.push([x, 0, -13.5 - 5 * rnd(i, 2), 1.7 + 1.2 * rnd(i, 3), i]); } wood(root, 'leaf', W); return B; },
    road(span) { const B = scene(span), { root, S } = B; day(S, span, { near: 9, far: 50, fog: 0xb0d2ea }); B.cam = { dir: [.14, .13, 1] }; root.add(sky('#2f82d2', '#c4e0f2', .8, 17), K.mesh(new T.PlaneGeometry(80, 60).rotateX(-HP), std(0x4f8c38), [0, -.03, -20])); const b = new K.Batch(), wh = std(0xf0f0ea), dk = std(0x20262c), kerb = std(0xb4b8ba); b.add(new T.PlaneGeometry(60, 5).rotateX(-HP), std(0x474c51), [0, -.012, -.6]).add(new T.PlaneGeometry(60, 1.1).rotateX(-HP), kerb, [0, .03, -3.66]).add(K.box(60, .06, .08), std(0xd0d2d2), [0, .005, -3.12]); for (let i = -14; i < 14; i++) b.add(new T.PlaneGeometry(.7, .06).rotateX(-HP), wh, [i * 1.4, -.006, -1.35]);
      const wheel = [], car = (x, z, c) => { const m = std(c, { roughness: .3, metalness: .2, envMapIntensity: .8 }), g = std(0x9cc4dc, { roughness: .1, envMapIntensity: 1 }); b.add(K.rbox(1.9, .34, .8, .1, 2), m, [x, .33, z]).add(K.rbox(1.02, .32, .7, .12, 2), g, [x - .06, .6, z]).add(K.rbox(.9, .04, .66, .02, 1), m, [x - .06, .765, z]).add(K.box(.05, .28, .72), m, [x - .06, .6, z]).add(K.rbox(.05, .08, .16, .02, 1), wh, [x + .95, .38, z + .26]); for (const u of [-.6, .6]) b.add(K.cyl(.17, .17, .84, 28).rotateX(HP), dk, [x + u, .17, z]).add(K.cyl(.09, .09, .86, 20).rotateX(HP), kerb, [x + u, .17, z]); }; car(-2.4, -2.5, 0x2468b8); car(2.3, -2.55, 0xc8a020);
      [[-5.2, 0xe8d8b8, 1.5], [-2.6, 0xd8e2e6, 1.8], [.3, 0xe6c8a8, 1.4], [3, 0xdce4d0, 1.7], [5.8, 0xe8dcc4, 1.5]].forEach(([x, c, h], i) => { const z = -7.2 - .3 * (i % 2); b.add(K.box(2, h, 1.4), std(c), [x, h / 2, z]).add(new T.CylinderGeometry(.001, 1.55, .8, 4).rotateY(Math.PI / 4), std([0x9a3e2c, 0x5a6066, 0x8a4a2a][i % 3]), [x, h + .4, z]).add(K.box(.36, .72, .03), std(0x5a3a24), [x + .2, .36, z + .71]); for (const u of [-.6, .75]) b.add(K.box(.4, .4, .03), std(0x7fb0d0, { roughness: .2 }), [x + u, h * .62, z + .71]); }); b.build(root); const L = []; for (let i = 0; i < 40; i++) L.push([(rnd(i, 1) - .5) * 34, 0, (i % 3 ? -9.6 : -4.9) - 1.2 * rnd(i, 2), 1 + .9 * rnd(i, 3), i]); wood(root, 'leaf', L.filter(q => q[2] < -6 || Math.abs(q[0]) > 1.6)); return B; },
    kitchen(span) { const B = scene(span), { root, S } = B; S.scene.background = new T.Color(0xcfd8d8); S.scene.traverse(q => { if (q.isHemisphereLight) { q.color.setHex(0xfff2e0); q.groundColor.setHex(0x8a7660); q.intensity = .5; } if (q.isDirectionalLight && !q.castShadow) q.intensity = .2; }); const b = new K.Batch(), Z = -1.15, door = std(0xb98a55, { roughness: .6 }), wd = std(0x9a6a3c, { roughness: .6 }), wt = std(0xe8e2d4), st = M.steel(); table(root, 3.2, 1.05, .8, 0x9a6a3e);
      const tile = K.canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#4d7672'; c.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) { const v = Math.round(16 * rnd(i * 13 + j, 3)); c.fillStyle = `rgb(${104 + v},${150 + v},${144 + v})`; c.fillRect(i * w / 20 + 2, j * h / 10 + 2, w / 20 - 4, h / 10 - 4); } }), view = K.canvasTex(512, 384, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5aa6e6'); g.addColorStop(.7, '#d8eef8'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = ['#3f7a34', '#4f8c3c', '#6aa448'][i % 3]; c.beginPath(); c.arc(rnd(i, 1) * w, h * (.8 + .22 * rnd(i, 2)), 16 + 34 * rnd(i, 3), 0, 7); c.fill(); } });
      root.add(K.mesh(new T.PlaneGeometry(9, 3.6), std(0xffffff, { map: tile, roughness: .4 }), [0, .7, Z], null, false), K.mesh(new T.PlaneGeometry(.98, .82), new T.MeshBasicMaterial({ map: view }), [-.35, .72, Z + .012], null, false), K.mesh(new T.PlaneGeometry(12, 6).rotateX(-HP), std(0x8a7256), [0, -.86, 0])); for (const [x, w] of [[-1.55, .62], [.72, .62], [1.36, .62], [-2.2, .62], [2, .62]]) b.add(K.rbox(w, .7, .3, .012), door, [x, 1.02, Z + .16]).add(K.rbox(w - .1, .56, .012, .006), std(0xc79a64, { roughness: .6 }), [x, 1.02, Z + .315]).add(K.cyl(.01, .01, .1, 12), st, [x + w / 2 - .1, .78, Z + .335]);
      b.add(K.box(1.08, .05, .06), wt, [-.35, .29, Z + .03]).add(K.box(1.08, .05, .06), wt, [-.35, 1.15, Z + .03]).add(K.box(.05, .9, .06), wt, [-.87, .72, Z + .03]).add(K.box(.05, .9, .06), wt, [.17, .72, Z + .03]).add(K.box(.025, .84, .04), wt, [-.35, .72, Z + .03]).add(K.box(7, .05, .5), std(0xd8d2c4, { roughness: .35 }), [0, .02, Z + .24]).add(K.box(7, .8, .44), door, [0, -.42, Z + .22]).add(K.rbox(1.3, .025, .14, .006), wd, [1.2, .5, Z + .08]); [0xc85a3a, 0xe0b040, 0x6a9a4a, 0xd8d0c0, 0x4a7aa8].forEach((c, i) => b.add(K.cyl(.045, .045, .11, 24), std(c, { roughness: .4 }), [.72 + i * .22, .568, Z + .08]).add(K.cyl(.047, .047, .018, 24), wd, [.72 + i * .22, .632, Z + .08])); b.add(K.lathe([[0, 0], [.12, 0], [.14, .05], [.13, .14], [.05, .2], [0, .2]], 36), std(0xb8322a, { roughness: .35, envMapIntensity: .6 }), [-1.5, .045, Z + .26]).add(K.cyl(.05, .06, .1, 26), std(0xb0623a), [.02, .36, Z + .1]).add(new T.IcosahedronGeometry(.09, 1), std(0x3f8a34, { flatShading: true }), [.02, .46, Z + .1]); b.build(root); return B; }
  };
  /* The one door to every place */
  LAB.where = (name, span, L, D) => { LAB.bright = !!name && name !== 'lab' && name !== 'stage'; if (!name || name === 'lab') return bench(span, L, D); if (!P[name]) throw Error('no place ' + name); return P[name](span); };
})();

/* Where each activity happens */
LAB.PLACE = ['aqschool','aqlane','aqdusk','stage'];

/* ===== models/periodic table ===== */
(function () {
  const K = LAB.kit, T = THREE, ODD = { 24: '3d⁵ 4s¹', 29: '3d¹⁰ 4s¹', 41: '4d⁴ 5s¹', 42: '4d⁵ 5s¹', 44: '4d⁷ 5s¹', 45: '4d⁸ 5s¹', 46: '4d¹⁰', 47: '4d¹⁰ 5s¹', 58: '4f¹ 5d¹ 6s²', 59: '4f³ 6s²', 60: '4f⁴ 6s²', 64: '4f⁷ 5d¹ 6s²', 78: '4f¹⁴ 5d⁹ 6s¹', 79: '4f¹⁴ 5d¹⁰ 6s¹', 90: '6d² 7s²', 91: '5f² 6d¹ 7s²', 92: '5f³ 6d¹ 7s²', 93: '5f⁴ 6d¹ 7s²', 96: '5f⁷ 6d¹ 7s²' };
  LAB.SY = ' H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
  LAB.FULL = LAB.NAME.concat('Rubidium,Strontium,Yttrium,Zirconium,Niobium,Molybdenum,Technetium,Ruthenium,Rhodium,Palladium,Silver,Cadmium,Indium,Tin,Antimony,Tellurium,Iodine,Xenon,Caesium,Barium,Lanthanum,Cerium,Praseodymium,Neodymium,Promethium,Samarium,Europium,Gadolinium,Terbium,Dysprosium,Holmium,Erbium,Thulium,Ytterbium,Lutetium,Hafnium,Tantalum,Tungsten,Rhenium,Osmium,Iridium,Platinum,Gold,Mercury,Thallium,Lead,Bismuth,Polonium,Astatine,Radon,Francium,Radium,Actinium,Thorium,Protactinium,Uranium,Neptunium,Plutonium,Americium,Curium,Berkelium,Californium,Einsteinium,Fermium,Mendelevium,Nobelium,Lawrencium,Rutherfordium,Dubnium,Seaborgium,Bohrium,Hassium,Meitnerium,Darmstadtium,Roentgenium,Copernicium,Nihonium,Flerovium,Moscovium,Livermorium,Tennessine,Oganesson'.split(','));
  LAB.NOBLE = [0, 2, 10, 18, 36, 54, 86, 118];
  LAB.zOf = s => LAB.SY.indexOf(s);
  /* Seat of an element: period p, group g (0 for the two f rows), block b, drawing row and column */
  LAB.seat = Z => { let p = 1; while (LAB.NOBLE[p] < Z) p++; const k = Z - LAB.NOBLE[p - 1]; let g, b, r = p - 1, c; if (p === 1) { g = Z === 1 ? 1 : 18; b = 's'; } else if (p < 4) { g = k < 3 ? k : k + 10; b = k < 3 ? 's' : 'p'; } else if (p < 6) { g = k; b = k < 3 ? 's' : k < 13 ? 'd' : 'p'; } else if (k < 4) { g = k; b = k < 3 ? 's' : 'd'; } else if (k < 18) { g = 0; b = 'f'; r = p + 1.35; c = k - 1; } else { g = k - 14; b = g < 13 ? 'd' : 'p'; } return { p, g, b, r, c: c === undefined ? g - 1 : c, k }; };
  LAB.at = (p, g) => { for (let Z = LAB.NOBLE[p - 1] + 1; Z <= LAB.NOBLE[p]; Z++) if (LAB.seat(Z).g === g) return Z; return 0; };
  LAB.BC = { s: 0xd8344f, p: 0x2f7fe0, d: 0xd99a1c, f: 0x2c9c62 };
  /* Configuration of the outer part, for Z up to 118, by the plain order with the well-known exceptions of period 4 */
  LAB.outerConf = Z => { const { p, b, k } = LAB.seat(Z), S = LAB.sup, core = LAB.NOBLE[p - 1], pre = core ? `[${LAB.SY[core]}] ` : ''; if (ODD[Z]) return pre + ODD[Z]; const d0 = p < 4 ? 0 : p < 6 ? Math.max(0, Math.min(10, k - 2)) : k === 3 || k === 17 ? 1 : k < 18 ? 0 : Math.min(10, k - 16), s = Math.min(2, k), q = p === 1 ? 0 : Math.max(0, k - (p < 4 ? 2 : p < 6 ? 12 : 26)), ff = p > 5 && k > 3 ? Math.min(14, k - 2) : 0; return pre + [ff ? `${p - 2}f${S(ff)}` : '', d0 ? `${p - 1}d${S(d0)}` : '', `${p}s${S(s)}`, q ? `${p}p${S(q)}` : ''].filter(Boolean).join(' '); };
  LAB.sup = n => String(n).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  /* The table as a wall of tiles. x, y is the middle; w is the full width.
     paint(key, Z => colour or 0 for a dark tile or null for none); lift(Z, colour, text) brings one tile forward */
  LAB.ptable = (root, b, x, y, w = 1.5, o = {}) => {
    const rows = o.rows || 9.35, s = w / 18, h = s * 1.12, H = rows * h, z = o.z || 0, pos = Z => { const q = LAB.seat(Z); return [x - w / 2 + (q.c + .5) * s, y + H / 2 - (q.r + .5) * h, z]; };
    b.add(K.rbox(w + .05, H + .05, .014, .008), K.mat.satin(0x081523), [x, y, z - .022]); for (const e of [-1, 1]) b.add(K.cyl(.01, .01, y - H / 2, 14), K.mat.steel(), [x + e * w * .4, (y - H / 2) / 2, z - .03]).add(K.cyl(.05, .055, .014, 32), K.mat.black(), [x + e * w * .4, .008, z - .03]);
    const im = new T.InstancedMesh(K.rbox(s * .92, h * .92, .016, .004, 1), new T.MeshStandardMaterial({ roughness: .45, metalness: .1 }), 118), ob = new T.Object3D(), col = new T.Color(), max = o.max || 118; im.frustumCulled = false; root.add(im);
    const ink = K.mesh(new T.PlaneGeometry(w, H), new T.MeshBasicMaterial({ transparent: true, depthWrite: false }), [x, y, z + .0095], null, false); ink.receiveShadow = false; ink.renderOrder = 4; root.add(ink); let key = null, tex = null;
    const card = K.screen(s * 2.3, h * 2.3, 360), cz = z + .11; card.visible = false; root.add(card);
    const api = { pos, s, h, x, y, H, w, im, card, paint(k, f, txt) { if (k === key) return; key = k; const show = []; for (let Z = 1; Z <= 118; Z++) { const c = Z > max ? null : f(Z), p = pos(Z); ob.position.set(p[0], p[1], p[2]); ob.scale.setScalar(c === null ? 0 : 1); ob.updateMatrix(); im.setMatrixAt(Z - 1, ob.matrix); im.setColorAt(Z - 1, col.setHex(c || 0x16293c)); if (c !== null) show.push([Z, c]); } im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; if (tex) tex.dispose(); const PX = 1800; tex = K.canvasTex(PX, Math.round(PX * H / w), (g, W, Hh) => { g.textAlign = 'center'; for (const [Z, c] of show) { const p = pos(Z), X = (p[0] - x + w / 2) / w * W, Y = (y + H / 2 - p[1]) / H * Hh, t = txt ? txt(Z) : LAB.SY[Z]; g.fillStyle = c ? '#ffffff' : '#7f9bb0'; g.font = `700 ${t.length > 2 ? 34 : 46}px system-ui,sans-serif`; g.fillText(t, X, Y + 17); } }); ink.material.map = tex; ink.material.needsUpdate = true; },
      lift(Z, c, t1, t2) { card.visible = !!Z; if (!Z) return; const p = pos(Z), e = (w / 2) - s * 1.2; card.position.set(Math.max(x - e, Math.min(x + e, p[0])), p[1], cz); card.set([Z, c, t1, t2].join(), (g, W, Hh) => { g.fillStyle = LAB.css(c); g.fillRect(0, 0, W, Hh); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.strokeRect(5, 5, W - 10, Hh - 10); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `600 ${Hh * .16}px system-ui,sans-serif`; g.fillText(t1 === undefined ? Z : t1, W / 2, Hh * .22); g.font = `800 ${Hh * .42}px system-ui,sans-serif`; g.fillText(LAB.SY[Z], W / 2, Hh * .64); g.font = `600 ${Hh * .13}px system-ui,sans-serif`; g.fillText(t2 === undefined ? '' : t2, W / 2, Hh * .87); }); } }; return api;
  };
  /* One free tile standing on the bench or on a stand: tile(root, w, h).set(key, top, big, low, colour) */
  LAB.card = (root, w, h, px = 320) => { const g = new T.Group(), p = K.screen(w, h, px), bk = K.mesh(K.rbox(w + .012, h + .012, .014, .004), K.mat.shell(0xe3eaf0), [0, 0, -.009]); g.add(p, bk); root.add(g); g.put = (t, big, low, c = 0x0d2b45) => p.set([t, big, low, c].join(), (q, W, H) => { q.fillStyle = LAB.css(c); q.fillRect(0, 0, W, H); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.font = `600 ${Math.min(H * .15, W * 1.55 / Math.max(6, String(t).length))}px system-ui,sans-serif`; q.fillText(t, W / 2, H * .21); q.font = `800 ${Math.min(H * (t === '' ? .62 : .4), W * (t === '' ? 1.45 : 1.25) / Math.max(2, String(big).length))}px system-ui,sans-serif`; q.fillText(big, W / 2, H * (t === '' ? .68 : .62)); q.font = `600 ${Math.min(H * .14, W * 1.6 / Math.max(6, String(low).length))}px system-ui,sans-serif`; q.fillText(low, W / 2, H * .87); }); return g; };
  /* Three large cards on stands for the challenges */
  LAB.trio = (root, b, X = [-.4, 0, .4], y = .5, w = .34) => X.map(x => { const c = LAB.card(root, w, w * .92, 460); c.position.set(x, y, 0); b.add(K.cyl(.009, .009, y - w * .46, 16), K.mat.steel(), [x, (y - w * .46) / 2, -.012]).add(K.cyl(.07, .078, .018, 40), K.mat.black(), [x, .01, -.012]); return c; });
  LAB.num = (v, d = 0) => LAB.fmt(v, d).replace('-', '−');
})();

/* ===== models/glassware ===== */
/* Vessels with liquid, burner, digital balance, molecules and small helpers for the wet-chemistry labs. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  /* Outlines from the middle of the bottom to the rim: [radius, height] */
  LAB.SHAPE = {
    beaker: (r, h) => [[0, .004], [r - .012, .004], [r, .016], [r, h - .01], [r + .012, h]],
    conical: (r, h) => [[0, .004], [r - .012, .004], [r, .018], [r * .96, h * .1], [r * .3, h * .72], [r * .27, h * .8], [r * .27, h - .008], [r * .32, h]],
    volumetric: (r, h) => { const P = [[0, .004], [r * .5, .004]], c = h * .25; for (let i = 0; i <= 22; i++) { const a = -1.02 + i * .108; P.push([Math.max(r * .15, r * Math.cos(a)), c + (c - .004) / Math.sin(1.02) * Math.sin(a) * (a < 0 ? 1 : 1.02)]); } const t = P[P.length - 1][1]; P.push([r * .145, t + h * .03], [r * .14, h - .006], [r * .18, h]); return P.filter((p, i) => !i || p[1] >= P[i - 1][1]); },
    tube: (r, h) => [[0, 0], [r * .5, r * .13], [r * .87, r * .5], [r, r], [r, h - .006], [r * 1.15, h]],
    jar: (r, h) => [[0, .004], [r - .008, .004], [r, .012], [r, h]]
  };
  /* pot(root, outline, [x, y, z], { max: height of a full liquid }) → put(level 0..1, colour, opacity), top(level) */
  LAB.pot = (root, prof, pos, o = {}) => {
    const g = new T.Group(), H = o.max || prof[prof.length - 1][1] * .86, gm = new T.MeshPhysicalMaterial({ color: 0xe6f5ff, transparent: true, opacity: o.op || .13, roughness: .04, clearcoat: .4, envMapIntensity: .8, side: T.DoubleSide, depthWrite: false }), gl = K.mesh(K.lathe(prof, 56), gm, null, null, false); gl.renderOrder = 6; g.add(gl); g.position.set(...pos); root.add(g); const day = LAB.bright; if (day) { gm.color.setHex(0xa9cbdc); gm.envMapIntensity = .5; gm.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', 'float eg=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.16,.27,.34),eg*.7);gl_FragColor.a=clamp(gl_FragColor.a+eg*.62,0.,1.);\n#include <dithering_fragment>'); }; } // glass needs darker edges in daylight
    const lm = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }), lq = new T.Mesh(new T.BufferGeometry(), lm); lq.renderOrder = 4; lq.visible = false; g.add(lq); let key = '';
    const rad = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [a, b] = [prof[i - 1], prof[i]], u = (y - a[1]) / Math.max(1e-6, b[1] - a[1]); return a[0] + (b[0] - a[0]) * u; } return prof[prof.length - 1][0]; };
    return { g, H, rad, top: k => k * H, lm, put(k, c = 0xdcefff, op = .34) { lm.color.setHex(c).multiplyScalar(op > .5 ? .26 : .7); lm.emissive.setHex(c).multiplyScalar(op > .5 ? .5 : .12); lm.opacity = op; if (day) { const w = lm.color, f = v => v * v * .8; w.setHex(c); w.setRGB(f(w.r), f(w.g), f(w.b)); lm.emissive.setHex(0); lm.opacity = Math.min(.86, op * 1.35 + .12); } if (o.tint) { const q = Math.max(0, op - .5) * 1.9 * Math.min(1, k * 1.2); gm.color.setHex(LAB.mix(0xe6f5ff, c, Math.min(1, q))); gm.envMapIntensity = .8 - .6 * Math.min(1, q); gm.opacity = (o.op || .13) * (1 + q); } const y = Math.round(k * H * 500) / 500; lq.visible = y > .006; if (!lq.visible || String(y) === key) return; key = String(y); const P = prof.filter(p => p[1] < y - .001).map(([r, q]) => [Math.max(0, r - .003), q + .002]); P.push([Math.max(0, rad(y) - .003), y], [0, y]); lq.geometry.dispose(); lq.geometry = K.lathe(P, 48); } };
  };
  /* Printed scale: marks from 0 to max along a height h, drawn on a thin strip in front of the glass */
  LAB.marks = (root, x, y, z, h, max, step, o = {}) => { const w = o.w || .1, m = new T.Mesh(new T.PlaneGeometry(w, h * 1.06), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: K.canvasTex(220, Math.round(220 * h * 1.06 / w), (g, W, H) => { g.strokeStyle = g.fillStyle = '#ffffff'; g.textAlign = 'right'; const n = Math.round(max / step), e = o.each || 2; g.lineWidth = 5; g.font = `700 ${o.font || 46}px system-ui,sans-serif`; for (let i = o.from || 1; i <= n; i++) { const Y = H - H * .03 - i / n * H * .94, big = i % e === 0; g.beginPath(); g.moveTo(W - 4, Y); g.lineTo(W - (big ? 62 : 34), Y); g.stroke(); if (big) g.fillText(String(+(i * step).toFixed(2)), W - 72, Y + 16); } }) })); m.position.set(x, y + h / 2, z); m.renderOrder = 8; root.add(m); return m; };
  /* Gas burner: fire(strength 0..1, clock) */
  LAB.burner = (root, b, x, z = 0, y = 0) => { b.add(K.lathe([[0, 0], [.075, 0], [.075, .02], [.024, .036], [.018, .13], [.021, .14], [0, .14]], 40), M.steel(), [x, y, z]).add(K.cyl(.006, .006, .09, 10).rotateZ(Math.PI / 2), M.brass(), [x + .05, y + .06, z]); const f = [[0x3f8dff, 1, .5], [0xffb347, .55, .75]].map(([c, k, op]) => { const m = new T.Mesh(K.lathe([[0, 0], [.024 * k, .02], [.028 * k, .05 * k], [.014 * k, .12 * k], [0, .17 * k]], 28), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.position.set(x, y + .14, z); m.renderOrder = 5; root.add(m); return m; }); return { fire(k, t) { f.forEach((m, i) => { m.visible = k > .01; m.scale.set(.7 + .4 * k, Math.max(.01, k * (1 + .07 * Math.sin(t * 23 + i * 2))), .7 + .4 * k); }); } }; };
  /* Tripod with a wire gauze at height y */
  LAB.tripod = (b, x, y, z = 0, r = .15) => { b.add(new T.TorusGeometry(r, .007, 10, 60).rotateX(Math.PI / 2), M.black(), [x, y - .006, z]).add(K.cyl(r - .004, r - .004, .003, 40), M.steel(), [x, y - .003, z]); for (let i = 0; i < 3; i++) { const a = i * 2.094 + .52; b.add(K.cyl(.006, .006, y, 10), M.black(), [x + r * Math.cos(a), y / 2, z + r * Math.sin(a)]); } };
  /* Digital balance: show(text). Things stand on it at height .078 */
  LAB.scales = (root, b, x, z = 0, w = .34) => { b.add(K.rbox(w, .056, w * .86, .014), M.shell(0xdfe7ed), [x, .032, z]).add(K.cyl(w * .4, w * .4, .01, 56), M.steel(), [x, .071, z]); const s = K.screen(w * .6, .04, 460); s.position.set(x, .033, z + w * .43 + .0015); root.add(s); return { y: .078, show: t => s.set(String(t), (g, W, H) => { g.fillStyle = '#04140c'; g.fillRect(0, 0, W, H); g.fillStyle = '#6dffa8'; g.textAlign = 'center'; g.font = `700 ${H * .82}px ui-monospace,monospace`; g.fillText(t, W / 2, H * .8); }) }; };
  /* Balloon with its neck at (0, 0, 0): size(radius) */
  LAB.balloon = (root, pos, c = 0xe0405c) => { const g = new T.Group(), m = K.mesh(K.lathe([[0, 2.24], [.42, 2.16], [.8, 1.86], [1, 1.36], [.9, .86], [.52, .34], [.16, .08], [.13, 0]].slice().reverse(), 48), new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .8, transparent: true, opacity: .9, side: T.DoubleSide })); g.add(m); g.position.set(...pos); root.add(g); return { g, size(r) { const k = Math.max(.02, r); m.scale.set(k, k, k); } }; };
  /* Atoms as balls, one instanced set per element: put([[symbol, x, y, z, scale]]) */
  LAB.CPK = { H: [0xf2f5f8, .62], C: [0x76828d, .84], N: [0x3f6df0, .8], O: [0xe23a3a, .78], S: [0xe8c62d, .98], Cl: [0x3fbf5f, .96], Na: [0xa06be0, 1.02], Mg: [0x7fd3c8, 1], Ca: [0x8fa3b5, 1.12], Fe: [0xc97a3a, 1], Cu: [0xd17a42, 1], K: [0x8a4fd0, 1.16], F: [0x8fe06a, .74], P: [0xf08a2a, .98], Br: [0xa3402a, 1.06], I: [0x7a3aa8, 1.18], B: [0xf0a0a0, .84], Al: [0xb9c2cc, 1], X: [0xffc94a, .8] };
  LAB.dots = (root, n, r, c) => { const m = new T.InstancedMesh(new T.SphereGeometry(r, 18, 12), new T.MeshLambertMaterial({ color: new T.Color(c).multiplyScalar(.5), emissive: new T.Color(c).multiplyScalar(.42) }), n), o = new T.Object3D(); m.frustumCulled = false; m.count = 0; root.add(m); m.tint = q => { m.material.color.setHex(q).multiplyScalar(.5); m.material.emissive.setHex(q).multiplyScalar(.42); }; m.put = L => { const k = Math.min(n, L.length); for (let i = 0; i < k; i++) { o.position.set(L[i][0], L[i][1], L[i][2]); o.scale.setScalar(L[i][3] === undefined ? 1 : L[i][3]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.count = k; m.instanceMatrix.needsUpdate = true; }; return m; };
  LAB.atoms = (root, n = 60, r = .026, els = Object.keys(LAB.CPK)) => { const S = {}; els.forEach(e => { S[e] = LAB.dots(root, n, r * LAB.CPK[e][1], LAB.CPK[e][0]); }); return { put(L) { for (const e of els) S[e].put(L.filter(q => q[0] === e).map(q => q.slice(1))); } }; };
  /* Shapes of small molecules in units of one ball radius: [symbol, x, y, z] */
  LAB.MOL = { H2: [['H', -.62, 0, 0], ['H', .62, 0, 0]], O2: [['O', -.8, 0, 0], ['O', .8, 0, 0]], N2: [['N', -.75, 0, 0], ['N', .75, 0, 0]], Cl2: [['Cl', -.95, 0, 0], ['Cl', .95, 0, 0]], H2O: [['O', 0, 0, 0], ['H', -.95, -.7, 0], ['H', .95, -.7, 0]], CO2: [['C', 0, 0, 0], ['O', -1.4, 0, 0], ['O', 1.4, 0, 0]], CO: [['C', -.75, 0, 0], ['O', .75, 0, 0]], NH3: [['N', 0, .2, 0], ['H', -1.05, -.45, .3], ['H', 1.05, -.45, .3], ['H', 0, -1.02, .5]], CH4: [['C', 0, 0, 0], ['H', 0, 1.2, 0], ['H', -1.12, -.42, .3], ['H', 1.12, -.42, .3], ['H', .05, -1, .7]], HCl: [['Cl', -.45, 0, 0], ['H', .95, 0, 0]], NO: [['N', -.75, 0, 0], ['O', .75, 0, 0]], NO2: [['N', 0, .3, 0], ['O', -1.2, -.4, 0], ['O', 1.2, -.4, 0]], N2O: [['N', -1.45, 0, 0], ['N', 0, 0, 0], ['O', 1.45, 0, 0]], O: [['O', 0, 0, 0]], C: [['C', 0, 0, 0]], S: [['S', 0, 0, 0]], Fe: [['Fe', 0, 0, 0]], Mg: [['Mg', 0, 0, 0]] };
  /* Atoms of one molecule at a place, turned by an angle in the picture plane */
  LAB.place = (m, x, y, z, r = .026, a = 0, k = 1) => LAB.MOL[m].map(([e, u, v, w]) => [e, x + r * k * (u * Math.cos(a) - v * Math.sin(a)), y + r * k * (u * Math.sin(a) + v * Math.cos(a)), z + r * k * w, k]);
  LAB.ease = (t, a, b) => { const u = K.clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  LAB.mix = (a, b, u) => { const k = K.clamp(u, 0, 1), f = s => { const p = a >> s & 255, q = b >> s & 255; return Math.round(p + (q - p) * k) << s; }; return f(16) | f(8) | f(0); };
  /* Rising bubbles: list of points inside a round vessel */
  LAB.rise = (n, x, y0, y1, r, t, z = 0) => Array.from({ length: n }, (_, i) => { const u = (t * (.5 + (i * 37 % 11) / 14) + i * .618) % 1, a = i * 2.4, q = r * Math.sqrt((i * 29 % 17) / 17); return [x + q * Math.cos(a), y0 + (y1 - y0) * u, z + q * Math.sin(a)]; });
  /* pH paper colours */
  LAB.phc = p => { const S = [[0, 0xd01f2f], [2, 0xe5452b], [3, 0xf07a25], [5, 0xf2c230], [7, 0x4fae4a], [9, 0x2a8f9c], [11, 0x3558b8], [14, 0x5b2a8c]]; for (let i = 1; i < S.length; i++) if (p <= S[i][0]) return LAB.mix(S[i - 1][1], S[i][1], (p - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); return S[7][1]; };
  /* Fixed pseudo-random numbers */
  LAB.rnd = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  LAB.yes = [{ v: 1, label: 'Yes' }, { v: 0, label: 'No' }];
  LAB.opt = (...L) => L.map(v => Array.isArray(v) ? { v: v[0], label: v[1] } : { v, label: String(v) });
})();

/* ===== molecules with bonds, lone pairs and dot symbols (Chapters 4 to 9) ===== */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, V = (...a) => new T.Vector3(...a);
  Object.assign(LAB.CPK, { Be: [0x9fd06a, .82], Li: [0xb06ae0, .95], Si: [0xc9a67a, 1], Xe: [0x4fb6c8, 1.15], Mn: [0x9a7ac8, 1], Cr: [0x8a99c8, 1], Zn: [0x8d93b8, 1], Ag: [0xd5dbe2, 1.05], R: [0xffc94a, .8] });
  /* Unit directions of the regular shapes */
  const s3 = 1 / Math.sqrt(3), q3 = Math.sqrt(3) / 2;
  LAB.DIR = { 2: [[-1, 0, 0], [1, 0, 0]], 3: [[0, 1, 0], [-q3, -.5, 0], [q3, -.5, 0]], 4: [[0, 1, 0], [0, -1 / 3, .9428], [-.8165, -1 / 3, -.4714], [.8165, -1 / 3, -.4714]], 5: [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-.5, 0, q3], [-.5, 0, -q3]], 6: [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], cube: [s3] };
  const aM = (e, op) => { const c = (LAB.CPK[e] || LAB.CPK.X)[0], m = new T.MeshPhysicalMaterial({ color: new T.Color(c).multiplyScalar(.8), roughness: .32, clearcoat: .7, emissive: c, emissiveIntensity: .1 }); if (op < 1) { m.transparent = true; m.opacity = op; m.depthWrite = false; } return m; };
  /* model(root, [x, y, z], { k: size of 1 angstrom, r: ball size }).show(id, atoms, bonds, lone pairs)
     atoms [[symbol, [x, y, z]]] in angstrom, bonds [[i, j, order, colour?]], lone [[i, [direction]]] */
  LAB.model = (root, pos, o = {}) => {
    const G = new T.Group(), k = o.k || .11, R = o.r || .05, mats = {}, bm = new T.MeshStandardMaterial({ color: 0xb8c4cf, roughness: .35, metalness: .2 }), dm = new T.MeshStandardMaterial({ color: 0xffd35a, roughness: .4, transparent: true, opacity: .65 }), lm = new T.MeshPhysicalMaterial({ color: 0x2fd0c0, roughness: .3, transparent: true, opacity: .42, depthWrite: false, emissive: 0x0f8f84, emissiveIntensity: .4 }), em = new T.MeshBasicMaterial({ color: new T.Color(0xaef7ff).multiplyScalar(1.3) }); let key = null, A = [];
    G.position.set(...pos); root.add(G); const add = (g, m, p, q) => { const x = K.mesh(g, m, p); if (q) x.quaternion.copy(q); G.add(x); return x; }, up = V(0, 1, 0);
    const stick = (p, q, r, m) => { const d = q.clone().sub(p), L = d.length(); if (L < 1e-4) return; add(new T.CylinderGeometry(r, r, L, 14), m, p.clone().add(q).multiplyScalar(.5).toArray(), new T.Quaternion().setFromUnitVectors(up, d.normalize())); };
    return {
      G, k, get atoms() { return A; },
      show(id, atoms, bonds = [], lone = []) {
        if (id === key) return; key = id; while (G.children.length) { const c = G.children[0]; G.remove(c); if (c.geometry) c.geometry.dispose(); } A = atoms.map(a => V(...a[1]).multiplyScalar(k));
        atoms.forEach(([e], i) => { add(new T.SphereGeometry(R * (LAB.CPK[e] || LAB.CPK.X)[1], 30, 20), mats[e] = mats[e] || aM(e, 1), A[i].toArray()); });
        for (const [i, j, n = 1, c] of bonds) { const d = A[j].clone().sub(A[i]).normalize(); let w = V(0, 0, 1).cross(d); if (w.length() < .2) w = V(1, 0, 0).cross(d); w.normalize(); const m = c ? (mats['b' + c] = mats['b' + c] || new T.MeshStandardMaterial({ color: c, roughness: .4 })) : bm, N = Math.ceil(n), g = R * .42; for (let q = 0; q < N; q++) { const f = (q - (N - 1) / 2) * g; stick(A[i].clone().addScaledVector(w, f), A[j].clone().addScaledVector(w, f), N > 1 ? R * .13 : R * .2, q >= n - .01 || (n % 1 && q === N - 1) ? dm : m); } }
        for (const [i, d] of lone) { const u = V(...d).normalize(), q = new T.Quaternion().setFromUnitVectors(up, u), L = R * 2.5; add(K.lathe([[0, .1], [.12, .22], [.27, .5], [.32, .72], [.25, .92], [0, 1.02]].map(([a, b]) => [a * L, b * L]), 26), lm, A[i].toArray(), q).renderOrder = 3; const w = V(0, 0, 1).cross(u); if (w.length() < .2) w.set(1, 0, 0); w.normalize(); for (const z of [-1, 1]) add(new T.SphereGeometry(R * .13, 12, 8), em, A[i].clone().addScaledVector(u, L * .72).addScaledVector(w, z * L * .13).toArray()); }
      },
      at(i, v) { G.updateMatrixWorld(); return v.copy(A[i] || V(0, 0, 0)).applyMatrix4(G.matrixWorld); }
    };
  };
  /* Round disc with an element symbol. put(text, colour, small text) */
  LAB.token = (root, r = .09, px = 256) => { const p = K.screen(2 * r, 2 * r, px, .8); p.geometry = new T.CircleGeometry(r, 56); root.add(p); const e = K.mesh(new T.TorusGeometry(r, .005, 8, 60), M.frame(0x8fa6b8)); p.add(e); p.put = (t, c, low = '') => { p.visible = !!t; if (t) p.set([t, c, low].join(), (g, w, h) => { g.fillStyle = LAB.css(c); g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${h * (t.length > 2 ? .3 : .42)}px system-ui,sans-serif`; g.fillText(t, w / 2, h * (low ? .5 : .64)); g.font = `800 ${h * .32}px system-ui,sans-serif`; g.fillText(low, w / 2, h * .87); }); }; return p; };
  /* Places of up to 8 dots round a symbol: right, top, left, bottom, first single and then in pairs */
  LAB.slot = (i, r, o = [0, 1, 2, 3], gap = .021) => { const a = o[i % 4] * Math.PI / 2, s = i < 4 ? -1 : 1; return [r * Math.cos(a) - s * gap * Math.sin(a), r * Math.sin(a) + s * gap * Math.cos(a)]; };
  LAB.TINT = { H: 0x5b6b7c, Li: 0x7d3fb0, Be: 0x4f7a2a, B: 0xa85a5a, C: 0x3d4853, N: 0x2747b8, O: 0xb02525, F: 0x3f8a2a, Na: 0x6f3fb0, Mg: 0x2a7d74, Al: 0x66717d, Si: 0x8a6a3f, P: 0xb05a10, S: 0x9a7d08, Cl: 0x1f7f3a, K: 0x5f2aa0, Ca: 0x4f6478, Br: 0x7a2a1c, I: 0x55267a, Xe: 0x1f7f90 };
  LAB.VAL = { H: 1, Li: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, Na: 1, Mg: 2, Al: 3, Si: 4, P: 5, S: 6, Cl: 7, K: 1, Ca: 2, Br: 7, I: 7, Xe: 8 };
  LAB.subs = n => n > 1 ? String(n).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[d]) : '';
  /* Card on a pole. put(top, big, low, colour) */
  LAB.sign = (root, b, x, y = .54, w = .36, h = .34, z = 0) => { const c = LAB.card(root, w, h, 480); c.position.set(x, y, z); b.add(K.cyl(.009, .009, y - h / 2, 14), M.steel(), [x, (y - h / 2) / 2, z - .012]).add(K.cyl(.07, .078, .018, 40), M.black(), [x, .01, z - .012]); return c; };
  LAB.half = v => v === .5 ? '½' : v % 1 ? Math.floor(v) + '½' : LAB.num(v, 0);
  LAB.GOOD = 0x176b45; LAB.BAD = 0x8a2a3c; LAB.ASK = 0x5b4713; LAB.MID = 0x8a4a12;
  LAB.pick = (...L) => L.map(v => Array.isArray(v) ? { v: v[0], label: String(v[1]) } : { v, label: String(v) });
  /* Note a result once for every finished run made by hand */
  LAB.once = (s, f) => { if (s.done && !s.seen && LAB.app.mode === 'manual') { s.seen = 1; s.note(f()); } };
  /* Five missions with three cards. cards[n] = [left, right, solution], each [top, big, low]; units by control */
  LAB.quiz = (cfg, cards, units = {}) => LAB.quest(Object.assign({ startLabel: 'Check', cam: { target: [0, .44, 0], w: 1.5, wNarrow: 1.5, h: .88 }, reads: [{ k: 'a', label: 'Left card' }, { k: 'b', label: 'Right card' }, { k: 'y', label: 'Your answer', c: 'amber' }, { k: 's', label: 'Result', c: 'net' }], note: 'Rounded values.', make(s, { root, b }) { const c = LAB.trio(root, b), key = () => s.M().use[0], val = () => { const v = s.P[key()]; return v === '' ? '' : LAB.num(v, 9).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + (units[key()] || ''); }, show = () => typeof s.P[key()] === 'number' ? val() : String(s.P[key()]); return { tmax: 1.4, sync() { const q = cards[s.P.m], ok = s.res === true; c[0].put(...q[0]); c[2].put(...q[1]); if (ok) c[1].put(...q[2], LAB.GOOD); else c[1].put('your answer', '?', show(), LAB.ASK); }, read() { const q = cards[s.P.m], j = e => e[0] + ': ' + e[1]; return { a: j(q[0]), b: j(q[1]), y: show() || '–', s: s.res === true ? 'right' : s.res ? 'not yet' : '–' }; }, labels: [] }; } }, cfg));
  /* Orbitals with signs: s ball, p dumbbell, h hybrid. put(kind, position, direction, sign, size, fade) */
  const PLUS = 0xff8a4a, MINUS = 0x4f9dff;
  LAB.orb = (root, op = .5) => { const mk = c => new T.MeshPhysicalMaterial({ color: new T.Color(c).multiplyScalar(.7), emissive: c, emissiveIntensity: .28, roughness: .35, transparent: true, opacity: op, depthWrite: false, clearcoat: .4 }), m = [mk(PLUS), mk(MINUS)], ball = new T.SphereGeometry(1, 40, 28), tear = K.lathe([[0, 0], [.1, .12], [.25, .34], [.36, .58], [.37, .76], [.28, .92], [.14, .985], [0, 1]], 40), G = new T.Group(), S = K.mesh(ball, m[0], null, null, false), A = K.mesh(tear, m[0], null, null, false), B = K.mesh(tear, m[1], null, [Math.PI, 0, 0], false), up = new T.Vector3(0, 1, 0), D = new T.Vector3(); [S, A, B].forEach(o => { o.renderOrder = 3; G.add(o); }); root.add(G);
    return { G, m, put(kind, p, d = [0, 1, 0], sign = 1, size = .12, fade = 1) { G.visible = !!kind; if (!kind) return; G.position.set(...p); G.quaternion.setFromUnitVectors(up, D.set(...d).normalize()); const s = kind === 's', h = kind === 'h' ? .34 : 1; S.visible = s; A.visible = B.visible = !s; S.material = A.material = m[sign > 0 ? 0 : 1]; B.material = m[sign > 0 ? 1 : 0]; m.forEach(q => { q.opacity = op * fade; }); S.scale.setScalar(size); A.scale.setScalar(size); B.scale.setScalar(size * h); } }; };
})();

/* ===== models/heat ===== */
/* Gas cylinder, thermometer, displays and charts for Chapters 5 to 9 */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  /* Small display. put(text, colour) */
  LAB.lcd = (root, pos, w = .22, h = .08) => { const s = K.screen(w, h, Math.round(w * 1900)), b = K.mesh(K.rbox(w + .02, h + .02, .016, .005), M.black(), [0, 0, -.01]); s.add(b); s.position.set(...pos); root.add(s); s.put = (t, c = '#6dffa8') => s.set(t + c, (g, W, H) => { g.fillStyle = '#04140c'; g.fillRect(0, 0, W, H); g.fillStyle = c; g.textAlign = 'center'; g.font = `700 ${Math.min(H * .66, W / (String(t).length * .62))}px ui-monospace,monospace`; g.fillText(t, W / 2, H * .72); }); return s; };
  /* Thermometer standing at pos, height h. put(0..1) */
  LAB.thermo = (root, pos, h = .4) => { const g = new T.Group(), red = new T.MeshLambertMaterial({ color: 0xd02030, emissive: 0x801018 }), gl = new T.MeshPhysicalMaterial({ color: 0xeaf6ff, transparent: true, opacity: .28, roughness: .1, depthWrite: false }), c = K.mesh(new T.CylinderGeometry(.0045, .0045, 1, 12), red); g.add(K.mesh(new T.SphereGeometry(.014, 20, 14), red), c, K.mesh(K.cyl(.0105, .0105, h, 20), gl, [0, h / 2, 0])); g.position.set(...pos); root.add(g); return { g, put(f) { const L = Math.max(.002, Math.min(1, f) * (h - .03)); c.scale.y = L; c.position.y = L / 2 + .01; } }; };
  /* Cylinder with a moving piston. put({ v: filling 0..1, t: temperature in K, n: number of dots, w: weights 0..6, k: clock, c: colour }) */
  LAB.piston = (root, b, x, o = {}) => {
    const r = o.r || .14, h = o.h || .5, y0 = o.y || .05, z = o.z || 0, pot = LAB.pot(root, LAB.SHAPE.jar(r, h), [x, y0, z], {}), g = new T.Group(), dots = LAB.balls(root, 60, .012, 0x7fd0ff, .5), W = Array.from({ length: 6 }, (_, i) => K.mesh(K.cyl(.062, .062, .022, 36), M.brass(), [0, .12 + i * .024, 0]));
    g.add(K.mesh(K.cyl(r - .006, r - .006, .03, 48), M.steel(), [0, .015, 0]), K.mesh(K.cyl(.012, .012, .1, 20), M.steel(), [0, .07, 0]), K.mesh(K.cyl(.07, .07, .012, 40), M.steel(), [0, .112, 0]), ...W); root.add(g); b.add(K.cyl(r + .03, r + .04, y0, 48), o.base ? M.shell(o.base) : M.black(), [x, y0 / 2, z]);
    const tri = q => { const f = q - Math.floor(q); return 1 - 4 * Math.abs(f - .5); };
    return { g, pot, top: v => y0 + v * (h - .06), put(q) { const H = Math.max(.02, q.v * (h - .06)), L = [], sp = Math.sqrt(Math.max(1, q.t) / 300), n = Math.min(60, q.n === undefined ? 30 : q.n); g.position.set(x, y0 + H, z); W.forEach((m, i) => { m.visible = i < (q.w || 0); }); for (let i = 0; i < n; i++) { const a = LAB.rnd(i, 1) * 6.28, rr = (r - .03) * tri(LAB.rnd(i, 2) + q.k * sp * (.12 + .1 * LAB.rnd(i, 3))); L.push([x + rr * Math.cos(a), y0 + .02 + (H - .035) * (.5 + .5 * tri(LAB.rnd(i, 4) + q.k * sp * (.1 + .14 * LAB.rnd(i, 5)))), z + rr * Math.sin(a), 1]); } dots.material.color.setHex(q.c || 0x7fd0ff); if (dots.material.emissive) dots.material.emissive.setHex(q.c || 0x7fd0ff); dots.put(L); } };
  };
  const F = (g, s, w = 700) => { g.font = `${w} ${s}px system-ui,sans-serif`; };
  /* Bars up and down. o = { title, y: [min, max], bars: [[label, value, colour, text?, outline?]] } */
  LAB.bars = (mon, key, o) => mon.set(key, (g, w, h) => { const n = o.bars.length, [a, b] = o.y, Y = v => h * (.84 - (v - a) / (b - a) * .64), bw = w * .9 / n; g.fillStyle = '#071526'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#dff3ff'; F(g, h * .07); g.fillText(o.title, w / 2, h * .1); g.fillStyle = '#5b7fa3'; g.fillRect(w * .04, Y(0) - 1, w * .92, 3); o.bars.forEach(([t, v, c, s, hol], i) => { const x = w * .05 + bw * (i + .5), W = Math.min(bw * .66, w * .2), y0 = Y(0), y1 = Y(Math.max(a, Math.min(b, v))); g.globalAlpha = hol ? .35 : 1; g.fillStyle = c; g.fillRect(x - W / 2, Math.min(y0, y1), W, Math.abs(y1 - y0)); g.globalAlpha = 1; if (hol) { g.strokeStyle = c; g.lineWidth = 4; g.setLineDash([12, 8]); g.strokeRect(x - W / 2, Math.min(y0, y1), W, Math.abs(y1 - y0)); g.setLineDash([]); } g.fillStyle = '#fff'; F(g, Math.min(h * .064, bw * .24)); g.fillText(s === undefined ? LAB.num(v, 0) : s, x, v < 0 ? y1 + h * .065 : y1 - h * .022); g.fillStyle = '#cfe9ff'; F(g, Math.min(h * .056, bw * .21), 600); g.fillText(t, x, h * .945); }); });
  /* Energy levels with arrows. o = { title, y: [min, max], lev: [[x0, x1, value, text, colour, below?]], arr: [[x, from, to, colour, text]] }, x from 0 to 1 */
  LAB.levels = (mon, key, o) => mon.set(key, (g, w, h) => { const [a, b] = o.y, Y = v => h * (.92 - (v - a) / (b - a) * .74); g.fillStyle = '#071526'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#dff3ff'; F(g, h * .066); g.fillText(o.title, w / 2, h * .1); for (const [x0, x1, v, t, c, lo] of o.lev) { g.fillStyle = c || '#8fc7ff'; g.fillRect(w * x0, Y(v) - 3, w * (x1 - x0), 7); g.fillStyle = '#fff'; F(g, h * .056); g.fillText(t, w * (x0 + x1) / 2, Y(v) + h * (lo ? .066 : -.024)); } for (const [x, p, q, c, t, left] of o.arr || []) { const X = w * x, y0 = Y(p), y1 = Y(q), d = Math.sign(y1 - y0) || 1; if (Math.abs(y1 - y0) < 6) continue; g.strokeStyle = g.fillStyle = c; g.lineWidth = 7; g.beginPath(); g.moveTo(X, y0); g.lineTo(X, y1 - d * 14); g.stroke(); g.beginPath(); g.moveTo(X, y1); g.lineTo(X - 12, y1 - d * 20); g.lineTo(X + 12, y1 - d * 20); g.fill(); if (t) { g.textAlign = left ? 'right' : 'left'; F(g, h * .056); g.fillText(t, X + w * (left ? -.018 : .018), (y0 + y1) / 2 + h * .02); g.textAlign = 'center'; } } });
})();

/* ===== organic molecules from a short text (Chapters 8 and 9): C C=C C#C c1ccccc1 CC(C)O [C+] ===== */
(function () {
  const VAL = { C: 4, N: 3, O: 2, S: 2, F: 1, Cl: 1, Br: 1, I: 1, H: 1, Mg: 2, Na: 1, P: 3, R: 1 }, LEN = { CC1: 1.54, CC2: 1.34, CC3: 1.2, 'CC1.5': 1.4, CH1: 1.09, CO1: 1.43, CO2: 1.22, HO1: .96, CN1: 1.47, CN2: 1.28, CN3: 1.16, HN1: 1.01, CF1: 1.35, CCl1: 1.77, BrC1: 1.94, CI1: 2.14, CS1: 1.82, HS1: 1.34, NO1: 1.36, NO2: 1.22, OS2: 1.45, OS1: 1.58, CR1: 1.7, 'CN1.5': 1.34, 'CO1.5': 1.36, 'CS1.5': 1.71 };
  const len = (a, b, o) => LEN[[a, b].sort().join('') + o] || (o === 2 ? 1.3 : 1.5);
  /* parse: atoms {e, q (charge), r (radical), ar, n: [[j, order]]}; hydrogens are added at the end */
  const cache = {};
  const parse = LAB.parse = s => {
    if (cache[s]) return cache[s]; const A = [], st = [], ring = {}; let last = -1, ord = 0; const link = (i, j, o) => { o = o || (A[i].ar && A[j].ar ? 1.5 : 1); A[i].n.push([j, o]); A[j].n.push([i, o]); };
    for (let i = 0; i < s.length;) { const c = s[i]; if (c === '(') { st.push(last); i++; } else if (c === ')') { last = st.pop(); i++; } else if (c === '=') { ord = 2; i++; } else if (c === '#') { ord = 3; i++; } else if (c === '-') { ord = 1; i++; } else if (/\d/.test(c)) { if (ring[c] !== undefined) { link(ring[c], last, ord); delete ring[c]; } else ring[c] = last; ord = 0; i++; } else { let m, a = { q: 0, r: 0, n: [] }; if (c === '[') { m = s.slice(i).match(/^\[([A-Z][a-z]?)([+\-.]?)\]/); a.e = m[1]; a.q = m[2] === '+' ? 1 : m[2] === '-' ? -1 : 0; a.r = m[2] === '.' ? 1 : 0; } else { m = s.slice(i).match(/^(Cl|Br|Mg|Na|[A-Zcnos])/); a.e = m[1].length === 1 ? m[1].toUpperCase() : m[1]; a.ar = /^[cnos]$/.test(m[1]); } A.push(a); const k = A.length - 1; if (last >= 0) link(last, k, ord); ord = 0; last = k; i += m[0].length; } }
    const heavy = A.length; A.forEach((a, i) => { if (i >= heavy || a.e === 'H') return; let v = VAL[a.e] + (a.e === 'C' ? -Math.abs(a.q) : a.q) - a.r; if (a.e === 'S' && a.n.length > 2) v = 6; const sum = a.ar && a.e !== 'C' ? VAL[a.e] : a.n.reduce((t, x) => t + x[1], 0); a.h = Math.max(0, Math.round(v - sum - .01)); });
    for (let i = 0; i < heavy; i++) for (let k = 0; k < (A[i].h || 0); k++) { A.push({ e: 'H', q: 0, r: 0, n: [[i, 1]], h: 0 }); A[i].n.push([A.length - 1, 1]); }
    A.forEach(a => { const d = a.n.filter(x => x[1] === 2).length, t = a.n.some(x => x[1] === 3); a.hy = t || d > 1 && a.e === 'C' ? 1 : d || a.ar || a.e === 'C' && a.q > 0 || a.r ? 2 : 3; });
    /* smallest ring through every ring bond */
    const R = [], seen = {}; for (let i = 0; i < heavy; i++) for (const [j] of A[i].n) if (j > i && j < heavy) { const pr = { [i]: -1 }, Q = [i]; let ok = 0; while (Q.length && !ok) { const u = Q.shift(); for (const [v] of A[u].n) { if (v >= heavy || pr[v] !== undefined || u === i && v === j) continue; pr[v] = u; if (v === j) { ok = 1; break; } Q.push(v); } } if (ok) { const r = []; for (let v = j; v !== -1; v = pr[v]) r.push(v); const key = [...r].sort((a, b) => a - b).join(); if (!seen[key] && r.length < 9) { seen[key] = 1; R.push(r); } } }
    A.forEach((a, i) => { if (a.e === 'C' && a.q < 0 && R.some(r => r.includes(i)) && a.n.some(([j]) => A[j].hy === 2)) a.hy = 2; }); // a minus beside double bonds in a ring is flat
    const cnt = {}; A.forEach(a => { cnt[a.e] = (cnt[a.e] || 0) + 1; }); return cache[s] = { A, heavy, R, cnt };
  };
  LAB.formula = s => { const { cnt } = parse(s), q = parse(s).A.reduce((t, a) => t + a.q, 0), k = Object.keys(cnt).sort((a, b) => (a === 'C' ? -2 : a === 'H' ? -1 : 0) - (b === 'C' ? -2 : b === 'H' ? -1 : 0) || a.localeCompare(b)); return k.map(e => e + LAB.subs(cnt[e])).join('') + (q > 0 ? '⁺' : q < 0 ? '⁻' : ''); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  /* size of the branch behind bond i → j */
  const size = (A, i, j) => { const seen = { [i]: 1, [j]: 1 }, Q = [j]; let n = 0; while (Q.length) { const u = Q.shift(); if (A[u].e !== 'H') n++; for (const [v] of A[u].n) if (!seen[v]) { seen[v] = 1; Q.push(v); } } return n; };
  /* 3D places in angstrom. o.cis: double bonds cis; o.turn: { atom: angle } turns the groups behind that atom */
  LAB.org = (s, o = {}) => {
    const { A, heavy, R } = parse(s), P = Array(A.length), up = V(0, 0, 1), ringOf = i => R.filter(r => r.includes(i)), nor = {};
    const putRing = (r, i, dir, n) => { /* ring r with atom i at P[i]; dir points from i to the centre */ const N = r.length, k = r.indexOf(i), L = len(A[r[0]].e, A[r[1]].e, A[r[0]].n.find(x => x[0] === r[1])[1]), chair = N === 6 && r.every(q => A[q].hy === 3), rad = chair ? 1.4566 : L / 2 / Math.sin(Math.PI / N), c = P[i].clone().addScaledVector(dir, rad), a = dir.clone().negate(), b = n.clone().cross(a).normalize(), ch = chair ? .25 : 0; for (let q = 0; q < N; q++) { const t = (q * 2 * Math.PI) / N, id = r[(k + q) % N]; nor[id] = [n.clone(), c, chair ? (q % 2 ? 1 : -1) : 0]; if (!P[id]) P[id] = c.clone().addScaledVector(a, rad * Math.cos(t)).addScaledVector(b, rad * Math.sin(t)).addScaledVector(n, ch * (q % 2 ? 1 : -1) + ch); } };
    const grow = (i, par) => {
      for (const r of ringOf(i)) if (r.some(q => !P[q])) { const done = r.filter(q => P[q]); if (done.length > 1) { const e = done.slice(0, 2), m = P[e[0]].clone().add(P[e[1]]).multiplyScalar(.5), d = m.clone().sub(nor[e[0]][1]).normalize(), N = r.length, L = P[e[0]].distanceTo(P[e[1]]), rad = L / 2 / Math.sin(Math.PI / N), c = m.clone().addScaledVector(d, rad * Math.cos(Math.PI / N)), n = nor[e[0]][0].clone(), k = r.indexOf(i), nx = r[(k + 1) % N], a = P[i].clone().sub(c).normalize(), b = n.clone().cross(a).normalize(), sg = P[nx] ? Math.sign(P[nx].clone().sub(c).dot(b)) || 1 : -Math.sign((P[r[(k + N - 1) % N]] || P[i]).clone().sub(c).dot(b)) || 1; for (let q = 0; q < N; q++) { const id = r[(k + q) % N], t = sg * q * 2 * Math.PI / N; if (!P[id]) P[id] = c.clone().addScaledVector(a, rad * Math.cos(t)).addScaledVector(b, rad * Math.sin(t)); if (!nor[id]) nor[id] = [n, c]; } } else { const dir = par >= 0 ? P[i].clone().sub(P[par]).normalize() : V(1, 0, 0), n = par >= 0 && nor[par] ? nor[par][0] : up.clone(); if (Math.abs(n.dot(dir)) > .7) n.set(0, 1, 0); n.addScaledVector(dir, -n.dot(dir)).normalize(); putRing(r, i, dir, n); } r.filter(q => q !== i).forEach(q => grow(q, r.find(x => x !== q && A[q].n.some(y => y[0] === x)))); }
      const kids = A[i].n.filter(x => !P[x[0]]).sort((a, b) => (A[b[0]].e !== 'H') - (A[a[0]].e !== 'H') || size(A, i, b[0]) - size(A, i, a[0])); if (!kids.length) return; const D = [];
      if (nor[i]) { const [n, c, cs] = nor[i], r = P[i].clone().sub(c); r.addScaledVector(n, -r.dot(n)).normalize(); if (cs) D.push(r.clone().multiplyScalar(.943).addScaledVector(n, -cs * .333), n.clone().multiplyScalar(cs)); else if (kids.length === 1 && A[i].hy !== 3) D.push(r); else { const al = kids.length === 1 ? 1 : 0; [1, -1].forEach(q => D.push(r.clone().multiplyScalar(al ? .82 : .58).addScaledVector(n, q * (al ? .57 : .815)).normalize())); } }
      else { let e, a, p = par; if (p < 0) { p = kids[0][0]; const d = V(1, 0, 0); P[p] = P[i].clone().addScaledVector(d, len(A[i].e, A[p].e, kids[0][1])); e = d.clone().negate(); a = V(0, 1, 0); kids.shift(); } else { e = P[i].clone().sub(P[p]).normalize(); const g = A[p].n.map(x => x[0]).find(x => x !== i && P[x]); a = g !== undefined ? P[g].clone().sub(P[p]) : V(0, 1, 0); a.addScaledVector(e, -a.dot(e)); if (a.length() < .1) { a = V(0, 1, 0); a.addScaledVector(e, -a.dot(e)); } a.normalize(); const b = A[i].n.find(x => x[0] === p)[1]; if (!(o.cis && b === 2)) a.negate(); if (o.turn && o.turn[i]) a.applyAxisAngle(e, o.turn[i]); } const h = A[i].hy; if (h === 1) D.push(e.clone()); else if (h === 2) D.push(e.clone().multiplyScalar(.5).addScaledVector(a, .866), e.clone().multiplyScalar(.5).addScaledVector(a, -.866)); else [0, 2.0944, -2.0944].forEach(t => D.push(e.clone().multiplyScalar(1 / 3).addScaledVector(a.clone().applyAxisAngle(e, t), .9428))); if (par < 0) { nor0 = 1; } const all = kids.slice(); all.forEach((k, q) => { if (!P[k[0]]) P[k[0]] = P[i].clone().addScaledVector(D[q % D.length], len(A[i].e, A[k[0]].e, k[1])); }); [...(par < 0 ? [[p]] : []), ...all].forEach(k => grow(k[0], i)); return; }
      kids.forEach((k, q) => { P[k[0]] = P[i].clone().addScaledVector(D[q % D.length], len(A[i].e, A[k[0]].e, k[1])); }); kids.forEach(k => grow(k[0], i));
    }; let nor0 = 0;
    P[0] = V(0, 0, 0); grow(0, -1); const c = V(0, 0, 0); P.forEach(p => c.add(p)); c.multiplyScalar(1 / P.length); P.forEach(p => p.sub(c));
    /* longest direction along x, then flat side to the front */
    if (!o.raw) { let d = V(1, 0, 0), m = 0; for (let i = 0; i < heavy; i++) for (let j = i + 1; j < heavy; j++) { const l = P[i].distanceTo(P[j]); if (l > m) { m = l; d = P[j].clone().sub(P[i]).normalize(); } } if (d.x < 0) d.negate(); const q = new THREE.Quaternion().setFromUnitVectors(d, V(1, 0, 0)); P.forEach(p => p.applyQuaternion(q)); let sy = 0, sz = 0, yz = 0; P.slice(0, heavy > 2 ? heavy : P.length).forEach(p => { sy += p.y * p.y; sz += p.z * p.z; yz += p.y * p.z; }); const t = .5 * Math.atan2(2 * yz, sy - sz), qx = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -t); P.forEach(p => p.applyQuaternion(qx)); }
    const B = []; A.forEach((a, i) => a.n.forEach(([j, k]) => { if (j > i) B.push([i, j, k]); })); return { atoms: A.map((a, i) => [a.e, P[i].toArray()]), bonds: B, heavy, A };
  };
  /* Model that always fits into w x h. show(text, options), glow(list of atoms) marks atoms */
  LAB.mol = (root, pos, o = {}) => {
    const m = LAB.model(root, pos, { k: .11, r: .052 }), W = o.w || .7, H = o.h || .6, ring = Array.from({ length: 12 }, () => { const r = new THREE.Mesh(new THREE.SphereGeometry(.075, 26, 18), new THREE.MeshBasicMaterial({ color: 0xffd34a, transparent: true, opacity: .34, depthWrite: false })); r.visible = false; m.G.add(r); return r; }); let key = null, S = null, fit = 1;
    return { m, G: m.G, get fit() { return fit; }, get spec() { return S; }, show(s, q = {}) { const k = s + JSON.stringify(q) + (q.tint || ''); if (k !== key) { key = k; S = LAB.org(s, q); const b = q.bonds ? S.bonds.map((x, i) => q.bonds(x, i, S) || x) : S.bonds; m.show(k, S.atoms, b, q.lone || []); ring.forEach(r => m.G.add(r)); let mx = 0, my = 0; S.atoms.forEach(([, p]) => { mx = Math.max(mx, Math.hypot(p[0], p[2])); my = Math.max(my, Math.abs(p[1])); }); fit = Math.min(1.35, W / 2 / (mx * .11 + .05), H / 2 / (my * .11 + .05)); m.G.scale.setScalar(fit); } return S; }, glow(L, c = 0xffd34a) { ring.forEach((r, i) => { r.visible = L[i] !== undefined; if (r.visible) { r.position.copy(m.atoms[L[i]]); r.material.color.setHex(c); } }); }, at: (i, v) => m.at(i, v) };
  };
  /* Flat drawing on a monitor canvas. mode 'line' (bond-line), 'group' (CH₃, CH₂ ...), 'full' (all atoms) */
  LAB.flat = s => {
    const { A, heavy, R } = parse(s), P = Array(heavy), C = {}, rad = d => d * Math.PI / 180, put = (i, j, a) => { P[j] = [P[i][0] + Math.cos(a), P[i][1] + Math.sin(a)]; };
    const go = (i, par, sg) => {
      for (const r of R.filter(x => x.includes(i) && x.some(q => !P[q]))) { const N = r.length, R0 = .5 / Math.sin(Math.PI / N), k = r.indexOf(i), dn = r.filter(q => P[q]); let c, a0, s1 = 1; if (dn.length > 1) { const e = dn, m = [(P[e[0]][0] + P[e[1]][0]) / 2, (P[e[0]][1] + P[e[1]][1]) / 2], o = C[e[0]], d = Math.hypot(m[0] - o[0], m[1] - o[1]); c = [m[0] + (m[0] - o[0]) / d * R0 * Math.cos(Math.PI / N), m[1] + (m[1] - o[1]) / d * R0 * Math.cos(Math.PI / N)]; a0 = Math.atan2(P[i][1] - c[1], P[i][0] - c[0]); const nx = r[(k + 1) % N], t = P[nx] ? P[nx] : null, ref = t || P[r[(k + N - 1) % N]]; let da = Math.atan2(ref[1] - c[1], ref[0] - c[0]) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); s1 = (t ? 1 : -1) * Math.sign(da); } else { const a = par >= 0 ? Math.atan2(P[i][1] - P[par][1], P[i][0] - P[par][0]) : N === 6 ? -Math.PI / 6 : 0; c = [P[i][0] + R0 * Math.cos(a), P[i][1] + R0 * Math.sin(a)]; a0 = a + Math.PI; } for (let q = 0; q < N; q++) { const id = r[(k + q) % N]; if (!P[id]) P[id] = [c[0] + R0 * Math.cos(a0 + s1 * q * 2 * Math.PI / N), c[1] + R0 * Math.sin(a0 + s1 * q * 2 * Math.PI / N)]; C[id] = C[id] || c; } r.filter(q => q !== i).forEach(q => go(q, r.find(x => x !== q), 1)); }
      const kids = A[i].n.filter(x => x[0] < heavy && !P[x[0]]).map(x => x[0]).sort((a, b) => size(A, i, b) - size(A, i, a)); if (!kids.length) return; if (C[i]) { const a = Math.atan2(P[i][1] - C[i][1], P[i][0] - C[i][0]); kids.forEach((k, q) => put(i, k, a + (kids.length > 1 ? (q ? -1 : 1) * rad(35) : 0))); kids.forEach(k => go(k, i, 1)); return; }
      if (par < 0) { const n = kids.length, L = A[i].hy === 1 ? [0, 180] : n === 1 ? [A[kids[0]].hy === 1 ? 0 : 30] : n === 2 ? [30, 150] : n === 3 ? [30, 150, 270] : [20, 160, 250, 290]; kids.forEach((k, q) => put(i, k, rad(L[q]))); kids.forEach((k, q) => go(k, i, q % 2 ? 1 : -1)); return; }
      const t = Math.atan2(P[par][1] - P[i][1], P[par][0] - P[i][0]), n = kids.length, L = A[i].hy === 1 ? [180] : n === 1 ? [120 * -sg] : n === 2 ? [120 * -sg, 120 * sg] : [120 * -sg, 200 * -sg, 280 * -sg]; kids.forEach((k, q) => put(i, k, t + rad(L[q]))); kids.forEach((k, q) => go(k, i, A[i].hy === 1 ? sg : q ? sg : -sg));
    };
    P[0] = [0, 0]; go(0, -1, 1); return { A, heavy, R, P, C };
  };
  LAB.draw = (g, box, s, mode = 'line', o = {}) => {
    const { A, heavy, P, C, R } = LAB.flat(s), [X, Y, W, H] = box, col = { O: '#ff7a6a', N: '#7fa8ff', S: '#ffe06a', Cl: '#6ee07a', Br: '#ff9a5a', F: '#9af0a8', I: '#c79aff' }, Q = P.map(p => [...p]), L = [];
    A.slice(0, heavy).forEach((a, i) => { const all = mode === 'full'; if (!all || !a.h) return; const used = a.n.filter(x => x[0] < heavy).map(x => Math.atan2(P[x[0]][1] - P[i][1], P[x[0]][0] - P[i][0])).sort((x, y) => x - y); for (let k = 0; k < a.h; k++) { let best = 0, at = 0; if (!used.length) at = 0; else { used.sort((x, y) => x - y); used.forEach((u, q) => { const v = q + 1 < used.length ? used[q + 1] : used[0] + 2 * Math.PI, left = a.h - k, d = v - u; if (d > best + 1e-6) { best = d; at = u + d / (used.length === 1 ? left + 1 : 1 + Math.min(left, d > 3.2 ? left : 1)); } }); } used.push(Math.atan2(Math.sin(at), Math.cos(at))); L.push([i, [P[i][0] + .82 * Math.cos(at), P[i][1] + .82 * Math.sin(at)]]); } });
    const xs = [...Q, ...L.map(l => l[1])].map(p => p[0]), ys = [...Q, ...L.map(l => l[1])].map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = mode === 'line' ? .9 : 1.1, px = o.tight ? mode === 'line' ? .55 : 1 : pad, py = o.tight ? .34 : pad, k = Math.min(W / (x1 - x0 + 2 * px), H / (y1 - y0 + 2 * py), o.tight ? g.canvas.height * .2 : H * (o.max || .3)), T = p => [X + W / 2 + (p[0] - (x0 + x1) / 2) * k, Y + H / 2 - (p[1] - (y0 + y1) / 2) * k], lw = Math.max(3, k * .055);
    g.lineCap = 'round'; const line = (a, b, c) => { g.strokeStyle = c || '#dfeefa'; g.lineWidth = lw; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }, name = i => { const a = A[i], h = a.h; if (mode === 'full') return a.e; if (mode === 'line' && a.e === 'C' && !a.q && !a.r && heavy > 1 && !(o.show || []).includes(i)) return ''; return a.e + (h ? 'H' + LAB.subs(h) : ''); }, cut = (i, v) => name(i) ? Math.min(.36, .2 + .05 * name(i).length) * k * (v ? 1 : 1) : 0;
    A.slice(0, heavy).forEach((a, i) => a.n.forEach(([j, n]) => { if (j <= i || j >= heavy) return; const p = T(P[i]), q = T(P[j]), d = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], w = [-u[1], u[0]], A1 = [p[0] + u[0] * cut(i), p[1] + u[1] * cut(i)], B1 = [q[0] - u[0] * cut(j), q[1] - u[1] * cut(j)], hi = o.hot && o.hot.some(h => h[0] === i && h[1] === j || h[1] === i && h[0] === j) ? o.hotc || '#ffd35a' : null; const ar = n === 1.5, f = k * .11; if (n === 1 || ar || n === 3) line(A1, B1, hi); if (n === 3) [-1, 1].forEach(z => line([A1[0] + w[0] * f * z, A1[1] + w[1] * f * z], [B1[0] + w[0] * f * z, B1[1] + w[1] * f * z], hi)); if (n === 2) { const c = C[i] && C[i] === C[j] ? T(C[i]) : null; if (c) { const z = Math.sign((c[0] - p[0]) * w[0] + (c[1] - p[1]) * w[1]); line(A1, B1, hi); line([A1[0] + w[0] * 1.4 * f * z + u[0] * f, A1[1] + w[1] * 1.4 * f * z + u[1] * f], [B1[0] + w[0] * 1.4 * f * z - u[0] * f, B1[1] + w[1] * 1.4 * f * z - u[1] * f], hi); } else [-.6, .6].forEach(z => line([A1[0] + w[0] * f * z, A1[1] + w[1] * f * z], [B1[0] + w[0] * f * z, B1[1] + w[1] * f * z], hi)); } }));
    R.filter(r => r.every(i => A[i].ar)).forEach(r => { const c = T([r.reduce((t, i) => t + P[i][0], 0) / r.length, r.reduce((t, i) => t + P[i][1], 0) / r.length]); g.strokeStyle = '#dfeefa'; g.lineWidth = lw; g.beginPath(); g.arc(c[0], c[1], k * (r.length === 5 ? .45 : .56), 0, 7); g.stroke(); });
    L.forEach(([i, p]) => { const a = T(P[i]), b = T(p), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; line([a[0] + u[0] * k * .24, a[1] + u[1] * k * .24], [b[0] - u[0] * k * .2, b[1] - u[1] * k * .2], '#8fa9c0'); });
    g.textAlign = 'center'; const tx = (t, p, c, z) => { g.font = `800 ${k * z}px system-ui,sans-serif`; g.fillStyle = c; g.fillText(t, p[0], p[1] + k * z * .36); }; L.forEach(([, p]) => tx('H', T(p), '#cfe0ee', .32)); A.slice(0, heavy).forEach((a, i) => { const t = name(i); if (!t) return; const p = T(P[i]), left = t.length > 1 && heavy > 1 && a.n.filter(x => x[0] < heavy).every(x => P[x[0]][0] > P[i][0] + .2), z = mode === 'group' ? .33 : .4, h = a.h && mode !== 'full' ? 'H' + LAB.subs(a.h) : '', full = left && h ? h + a.e : t; g.font = `800 ${k * z}px system-ui,sans-serif`; const we = g.measureText(a.e).width, wf = g.measureText(full).width; tx(full, [p[0] + (h ? (left ? -1 : 1) * (wf - we) / 2 : 0), p[1]], col[a.e] || '#fff', z); if (a.q || a.r) { g.font = `800 ${k * .32}px system-ui,sans-serif`; g.fillStyle = a.q > 0 ? '#ff9a8a' : a.q < 0 ? '#8fc8ff' : '#ffd35a'; g.fillText(a.q > 0 ? '+' : a.q < 0 ? '−' : '•', p[0] + (left ? we : wf - we / 2) + k * .1 - (left ? we / 2 - k * .02 : 0), p[1] - k * .16); } });
    if (o.num) Object.entries(o.num).forEach(([i, t]) => { const p = P[i], ns = A[i].n.filter(x => x[0] < heavy).map(x => P[x[0]]); let u = [0, 0]; ns.forEach(q => { u[0] -= q[0] - p[0]; u[1] -= q[1] - p[1]; }); const d = Math.hypot(...u); u = d < .1 ? [0, -1] : [u[0] / d, u[1] / d]; tx(String(t), T([p[0] + .42 * u[0], p[1] + .42 * u[1]]), o.numc || '#ffd35a', .36); }); return { T: i => T(P[i]), k };
  };
  /* Molecule on the left in front of a dark disc, monitor on the right */
  LAB.two = (root, b, o = {}) => { const x = o.x === undefined ? -.42 : o.x, y = o.y || .56, r = o.r || .36; LAB.backdrop(root, b, x, y, r, 0, -.3); b.add(K().cyl(.012, .012, y - r, 16), K().mat.steel(), [x, (y - r) / 2, -.3]).add(K().cyl(.1, .11, .02, 44), K().mat.black(), [x, .01, -.3]); const mol = LAB.mol(root, [x, y, 0], { w: o.w || 2 * r * .92, h: o.h || 2 * r * .86 }), mon = LAB.monitor(root, b, o.mw || .84, o.mh || .68, o.mx === undefined ? .42 : o.mx, o.my || .57, -.12, 1250); return { mol, mon, x, y }; };
  const K = () => LAB.kit;
  /* Text board. fn(t, g, w, h) with t(text, x, y, size, colour, align, weight), all in parts of the height or width */
  LAB.board = (mon, key, title, fn) => mon.set(key, (g, w, h) => { g.fillStyle = '#071526'; g.fillRect(0, 0, w, h); const t = (s, x, y, z = .07, c = '#fff', a = 'center', wt = 700) => { g.font = `${wt} ${h * z}px system-ui,sans-serif`; const m = g.measureText(String(s)).width, mx = w * (a === 'center' ? .96 : a === 'left' ? .97 - x : x - .03); if (m > mx) g.font = `${wt} ${h * z * mx / m}px system-ui,sans-serif`; g.fillStyle = c; g.textAlign = a; g.fillText(String(s), w * x, h * y); }; if (title) t(title, .5, .105, .072, '#dff3ff'); fn(t, g, w, h); });
  LAB.box = (g, w, h, x, y, W, H, c, line) => { g.fillStyle = c; g.fillRect(w * x, h * y, w * W, h * H); if (line) { g.strokeStyle = line; g.lineWidth = 6; g.strokeRect(w * x, h * y, w * W, h * H); } };
  LAB.TWO = { target: [.02, .52, 0], w: 1.72, wNarrow: 1.84, h: 1.02 };
})();

/* ===== models/class 10 ===== */
/* Optical bench, mirrors, lenses, candle and rays for Class 10 */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE;
  /* Height of the optical axis. One centimetre of the real bench is .01 here. */
  LAB.AX = .3;
  /* Black board behind the bench, so that rays are easy to see */
  LAB.black = (root, b, x = 0, w = 1.3, h = .62, z = -.24) => LAB.backdrop(root, b, x, h / 2 + .015, w, h, z);
  /* Rail with a centimetre scale. zero = place of the mark 0; the numbers grow away from it on both sides */
  LAB.rail = (root, b, x0, x1, zero, step = 10) => { const L = x1 - x0, c = (x0 + x1) / 2; b.add(K.rbox(L, .03, .075, .006), M.metal(0x8f9aa6, .34), [c, .04, 0]); for (const x of [x0 + .05, x1 - .05]) b.add(K.rbox(.06, .026, .16, .008), M.black(), [x, .013, 0]);
    const w = Math.round(L * 1400), m = new T.Mesh(new T.PlaneGeometry(L - .01, .026), new T.MeshBasicMaterial({ map: K.canvasTex(w, Math.round(w * .026 / (L - .01)), (g, W, H) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, W, H); g.fillStyle = '#1a2530'; g.textAlign = 'center'; g.font = `700 ${H * .56}px system-ui,sans-serif`; for (let k = -40; k <= 40; k++) { const X = (zero + k * step / 200 - x0) / L * W; if (X < 8 || X > W - 8) continue; g.fillRect(X - 1, 0, 2, k % 2 ? H * .22 : H * .36); if (k % 2 === 0) g.fillText(String(Math.abs(k * step / 2)), X, H * .92); } }) })); m.position.set(c, .04, .0385); root.add(m); };
  /* Rider on the rail with a post up to height h. mv(x) */
  LAB.rider = (root, h = LAB.AX, c = 0x1f3d5c) => { const g = new T.Group(); g.add(K.mesh(K.rbox(.05, .036, .095, .008), M.paint(c), [0, .058, 0]), K.mesh(K.cyl(.0065, .0065, h - .07, 16), M.steel(), [0, .07 + (h - .07) / 2, 0])); root.add(g); g.mv = x => { g.position.x = x; g.visible = true; }; return g; };
  /* Candle that stands on the axis. put(x, m, solid): m = magnification, negative is upside down. solid false = a picture made of light */
  LAB.candle = (root, h = .07, y = LAB.AX) => { const g = new T.Group(), wax = new T.MeshPhysicalMaterial({ color: 0xd8475a, roughness: .5, emissive: 0x701020, emissiveIntensity: .35, transparent: true }), f1 = new T.MeshBasicMaterial({ color: new T.Color(0xffb030).multiplyScalar(1.7), transparent: true }), f2 = new T.MeshBasicMaterial({ color: new T.Color(0xfff2b0).multiplyScalar(1.6), transparent: true }), k = h / .07; g.add(K.mesh(K.cyl(.011 * k, .012 * k, .042 * k, 28), wax, [0, .021 * k, 0]), K.mesh(K.cyl(.0012 * k, .0012 * k, .008 * k, 8), M.black(), [0, .045 * k, 0]), new T.Mesh(K.lathe([[0, .046 * k], [.0068 * k, .053 * k], [.0052 * k, .06 * k], [0, .07 * k]], 24), f1), new T.Mesh(K.lathe([[0, .048 * k], [.003 * k, .053 * k], [0, .061 * k]], 18), f2)); root.add(g);
    g.put = (x, m = 1, solid = true) => { const a = Math.abs(m); g.visible = a > .01; g.position.set(x, y, 0); g.scale.set(Math.max(.12, a), m || .01, Math.max(.12, a)); wax.opacity = solid ? 1 : .5; f1.opacity = f2.opacity = solid ? 1 : .6; }; return g; };
  /* White screen across the rail. put(x, size) */
  LAB.paper = (root, h = .34, c = 0xf4f8fb) => { const g = LAB.rider(root, LAB.AX - h / 2, 0x5b6b7c), m = K.mesh(K.rbox(.006, h, h * .8, .002), new T.MeshStandardMaterial({ color: c, roughness: .9, transparent: true, opacity: .62, emissive: 0xffffff, emissiveIntensity: .12 }), [0, LAB.AX, 0]); g.add(m); g.sheet = m; return g; };
  /* Curved mirror with its middle (the pole) at x. kind 'concave' or 'convex', seen from the left. f in metres of the scene */
  LAB.curved = (root, b, x, kind, f = .2, r = .17, y = LAB.AX) => { const g = new T.Group(), R = 2 * f, s = kind === 'convex' ? 1 : -1, P = [], N = 26; for (let i = 0; i <= N; i++) { const q = r * i / N; P.push([q, s * (R - Math.sqrt(R * R - q * q))]); } const back = P.map(p => [p[0], p[1] + .007]).reverse(); g.add(K.mesh(K.xlathe(P, 64), new T.MeshStandardMaterial({ color: 0xe8f2fa, metalness: 1, roughness: .06, side: T.DoubleSide, emissive: 0x9fc4dc, emissiveIntensity: .16 })), K.mesh(K.xlathe(back, 64), new T.MeshStandardMaterial({ color: 0x4a2f24, roughness: .7, side: T.DoubleSide })), K.mesh(new T.TorusGeometry(r, .006, 12, 80), M.brass(), [P[N][1] + .003, 0, 0], [0, Math.PI / 2, 0])); g.position.set(x, y, 0); root.add(g); g.sag = P[N][1]; g.post = K.mesh(K.cyl(.008, .008, y - r - .05, 16), M.steel(), [x + P[N][1], .05 + (y - r - .05) / 2, 0]); root.add(g.post); return g; };
  /* Glass lens with its middle at x. bend > 0 convex, < 0 concave; the number is the bulge in metres */
  LAB.lens = (root, x, bend = .022, r = .15, y = LAB.AX, z = 0) => { const g = new T.Group(), rim = new T.Group(), m = new T.MeshPhysicalMaterial({ color: 0xaad8f0, transparent: true, opacity: .42, roughness: .03, clearcoat: 1, envMapIntensity: 1.5, side: T.DoubleSide, depthWrite: false }), gl = K.mesh(new T.BufferGeometry(), m, null, null, false); gl.renderOrder = 5; g.add(gl, rim); rim.add(K.mesh(new T.TorusGeometry(r + .003, .005, 12, 80), M.brass(), null, [0, Math.PI / 2, 0])); g.position.set(x, y, z); root.add(g); let key = null;
    g.bend = v => { if (v === key) return; key = v; const N = 22, e = v > 0 ? .004 : .004 - v, F = i => e + v * (1 - (i / N) ** 2), P = []; for (let i = 0; i <= N; i++) P.push([r * i / N, -F(i)]); for (let i = N; i >= 0; i--) P.push([r * i / N, F(i)]); gl.geometry.dispose(); gl.geometry = K.xlathe(P, 60); }; g.bend(bend); g.glass = m; return g; };
  /* Broken line of light through given points. put(points, end 0..1) */
  LAB.beam = (root, color, r = .0036, halo = 3) => { const ray = LAB.ray(root, color, r, halo, .2); ray.path = (P, end = 1) => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], (P[i][2] || 0) - (P[i - 1][2] || 0))); const L = D[D.length - 1] || 1, n = 72, kn = D.map((d, i) => i === 0 ? 0 : i === P.length - 1 ? 1 : Math.min(1 - (P.length - 1 - i) / n, Math.max(i / n, Math.round(d / L * n) / n))); ray.put(u => { let i = 1; while (i < P.length - 1 && u > kn[i] + 1e-9) i++; const w = (u - kn[i - 1]) / Math.max(1e-9, kn[i] - kn[i - 1]), a = P[i - 1], c = P[i]; return [a[0] + (c[0] - a[0]) * w, a[1] + (c[1] - a[1]) * w, (a[2] || 0) + ((c[2] || 0) - (a[2] || 0)) * w]; }, end); }; return ray; };
  /* Row of dots for lines that are only thought. put([[p, q], ...]) */
  LAB.dashed = (root, color = 0xffd35a, n = 160, r = .0032, gap = .02) => { const m = LAB.swarm(root, n, r, color, 1); m.lines = L => { const O = []; for (const [p, q] of L) { const d = Math.hypot(q[0] - p[0], q[1] - p[1], (q[2] || 0) - (p[2] || 0)), k = Math.floor(d / gap); for (let i = 0; i <= k; i++) { const u = i * gap / (d || 1); O.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, (p[2] || 0) + ((q[2] || 0) - (p[2] || 0)) * u]); } } m.put(O); }; return m; };
  /* Thin optics. A ray meets the mirror or lens at height y with slope a (rise per length, on its way); it leaves with slope a − y / f */
  LAB.bendRay = (a, y, f) => a - y / f;
  /* Image: v is measured on the side where real images lie. m < 0 is upside down. */
  LAB.image = (u, f) => { const v = Math.abs(u - f) < 1e-9 ? Infinity : u * f / (u - f); return { v, m: -v / u, real: v > 0 }; };
  /* Small mark on the axis: a pin with a ball */
  LAB.pin = (root, c = 0xffc53a, y = LAB.AX) => { const g = new T.Group(); g.add(K.mesh(new T.SphereGeometry(.0085, 20, 14), new T.MeshBasicMaterial({ color: c })), K.mesh(K.cyl(.0014, .0014, .05, 8), new T.MeshBasicMaterial({ color: c }))); g.position.y = y; root.add(g); return g; };
  /* The axis itself */
  LAB.axis = (root, x0, x1, y = LAB.AX, z = 0) => root.add(K.mesh(K.cyl(.0012, .0012, x1 - x0, 8).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x6d8798 }), [(x0 + x1) / 2, y, z], null, false));
  /* Small laser. put(x, y, angle): the light leaves at (x, y) */
  LAB.laser = (root, c = 0x23303e) => { const g = new T.Group(); g.add(K.mesh(K.cyl(.014, .014, .1, 28).rotateZ(Math.PI / 2), M.paint(c), [-.055, 0, 0]), K.mesh(K.cyl(.009, .012, .012, 24).rotateZ(-Math.PI / 2), M.brass(), [-.002, 0, 0]), K.mesh(K.cyl(.0145, .0145, .012, 28).rotateZ(Math.PI / 2), M.paint(0xdc143c), [-.09, 0, 0])); root.add(g); g.put = (x, y, a = 0, z = 0) => { g.position.set(x, y, z); g.rotation.z = a; }; return g; };
  /* Results table with an empty first line */
  LAB.rec = (s, head, first = 'Record one') => ({ head, rows: s.rows.length ? s.rows : [[first, ...head.slice(1).map(() => '–')]] });
  /* Round angle scale, 0° on the upright normal. */
  LAB.prot = (root, x, y, R, z = -.02, turn = 0) => { const m = new T.Mesh(new T.PlaneGeometry(2 * R, 2 * R), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: K.canvasTex(1024, 1024, (g, W) => { g.translate(W / 2, W / 2); g.strokeStyle = g.fillStyle = '#9fc6da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 34px system-ui,sans-serif'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, W * .485, 0, 7); g.stroke(); for (let a = 0; a < 360; a += 5) { const c = Math.cos(a * Math.PI / 180), q = Math.sin(a * Math.PI / 180), l = a % 10 ? .465 : .45; g.beginPath(); g.moveTo(c * W * .485, q * W * .485); g.lineTo(c * W * l, q * W * l); g.stroke(); if (a % 30 === 0) { const v = Math.abs(((a + 90 + 360) % 180)), t = v > 90 ? 180 - v : v; g.fillText(t + '°', c * W * .41, q * W * .41); } } }) })); m.position.set(x, y, z); m.rotation.z = turn; m.renderOrder = 3; root.add(m); return m; };
  /* Clear block */
  LAB.block = (root, w, h, d, pos, c = 0x9ed4f0, op = .34) => { const m = K.mesh(K.rbox(w, h, d, .004), new T.MeshPhysicalMaterial({ color: c, transparent: true, opacity: op, roughness: .04, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false, emissive: c, emissiveIntensity: .12 }), pos, null, false); m.renderOrder = 4; root.add(m); return m; };
  /* Refraction: angle in degrees going from index a to index b; NaN if no light passes */
  LAB.snell = (i, a, b) => Math.asin(a * Math.sin(i * Math.PI / 180) / b) * 180 / Math.PI;
  /* Follow a value smoothly */
  LAB.glide = (o, k, v, e = .002) => { const c = o[k]; o[k] = c === undefined || c === null ? v : Math.abs(v - c) < e ? v : c + (v - c) * .2; if (Math.abs(v - o[k]) > 0) LAB.moving = true; return o[k]; };
  /* A paused lab keeps drawing until every gliding part has reached its value */
  const act = LAB.act; LAB.act = (cfg, ...at) => act(Object.assign({}, cfg, { make(s, B) { const m = cfg.make(s, B); if (!m.ease) m.ease = () => { const on = LAB.moving; LAB.moving = false; return on && (!LAB.app.playing || !!s.done); }; return m; } }), ...at);
  LAB.deg = v => LAB.num(v, 1) + '°';
})();

/* ===== models/everyday things and their materials ===== */
/* LAB.stuff(root, name, [x, y, z], size, [rx, ry, rz]) → group. Every thing stands on y = 0; its longest side is about 1 at size 1. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, O3 = [0, 0, 0], two = { side: T.DoubleSide }, std = (n, o) => K.once('stuff' + n, () => new T.MeshStandardMaterial(o)), phy = (n, o) => K.once('stuff' + n, () => new T.MeshPhysicalMaterial(o));
  /* Materials with one look in all labs */
  const Q = LAB.STUFF = {
    steel: () => std('steel', { color: 0xdfe6ec, metalness: .5, roughness: .28, ...two }), iron: () => std('iron', { color: 0x8f9aa5, metalness: .5, roughness: .35, ...two }), wood: () => std('wood', { color: 0xb87a3e, roughness: .7, ...two }), pale: () => std('pale', { color: 0xe2b87c, roughness: .75, ...two }), clay: () => std('clay', { color: 0xb5623a, roughness: .92, ...two }), mud: () => std('mud', { color: 0x8a5f44, roughness: .85, ...two }), paper: () => std('paper', { color: 0xf6f2e6, roughness: .9, ...two }), rubber: () => std('rubber', { color: 0x22252a, roughness: .85, ...two }), red: () => std('red', { color: 0xd8342e, roughness: .6, ...two }),
    glass: () => phy('glass', { color: 0xc4ecf2, transparent: true, opacity: .36, roughness: .04, clearcoat: 1, envMapIntensity: 1.7, depthWrite: false, ...two }), clear: () => phy('clear', { color: 0x9fd4f6, transparent: true, opacity: .44, roughness: .18, clearcoat: .8, depthWrite: false, ...two }), rim: () => phy('rim', { color: 0xe6fbff, transparent: true, opacity: .75, roughness: .05, clearcoat: 1 })
  };
  const ball = new T.SphereGeometry(1, 36, 24), B = (b, m, p, r, rot = O3, g = ball) => b.add(g, m, p, rot, typeof r === 'number' ? [r, r, r] : r), ring = (b, m, y, r, t) => b.add(new T.TorusGeometry(r, t, 10, 44).rotateX(HP), m, [0, y, 0]);
  const cup = [[0, .02], [.2, .02], [.2, 0], [.215, 0], [.29, .9], [.3, .93], [.28, .93], [.2, .05], [0, .05]], text = (w, h, draw, px = 512) => new T.MeshStandardMaterial({ map: K.canvasTex(px, Math.round(px * h / w), draw), roughness: .7 });
  const spoon = (b, m) => { b.add(K.rbox(.66, .026, .06, .013), m, [-.17, .06, 0], [0, 0, .05]).add(K.rbox(.1, .03, .085, .015), m, [-.46, .045, 0], [0, 0, .05]).add(new T.SphereGeometry(1, 34, 14, 0, Math.PI * 2, HP, HP), m, [.32, .1, 0], O3, [.18, .085, .125]); b.add(new T.TorusGeometry(1, .06, 8, 44).rotateX(HP), m, [.32, .1, 0], O3, [.178, .12, .123]); };
  const ruler = (b, body, ink) => { b.add(K.rbox(1, .02, .17, .006), body, [0, .02, 0]); for (let i = 0; i <= 30; i++) { const h = i % 5 ? .035 : .065; b.add(K.box(.006, .003, h), ink, [-.46 + i * .92 / 30, .0315, -.08 + h / 2]); } };
  const X = {
    spoon(b) { spoon(b, Q.steel()); }, woodspoon(b) { spoon(b, Q.wood()); },
    ruler(b) { ruler(b, std('dull', { color: 0x97a5b2, metalness: .35, roughness: .55 }), M.matte(0x1c242c)); }, clearruler(b) { ruler(b, Q.clear(), M.matte(0x14406a)); },
    cup(b) { b.add(K.lathe(cup, 44), Q.steel(), O3); ring(b, Q.steel(), .3, .238, .008); ring(b, Q.steel(), .93, .29, .012); },
    glass(b) { b.add(K.lathe([[0, .1], [.17, .1], [.2, .06], [.28, .92], [.3, .93], [.3, .91], [.215, 0], [0, 0]], 44), Q.glass(), O3); ring(b, Q.rim(), .925, .29, .011); ring(b, Q.rim(), .02, .2, .014); b.add(K.cyl(.19, .19, .05, 40), Q.rim(), [0, .045, 0]); },
    kulhad(b) { b.add(K.lathe([[0, 0], [.2, 0], [.215, .04], [.26, .5], [.3, .84], [.33, .9], [.31, .93], [.275, .86], [.19, .07], [0, .07]], 44), Q.clay(), O3); for (const y of [.3, .5]) ring(b, Q.clay(), y, .235 + (y - .3) * .13, .013); },
    papercup(b) { b.add(K.lathe(cup, 40), Q.paper(), O3).add(new T.CylinderGeometry(.272, .237, .36, 40, 1, true), M.matte(0x2f86c8), [0, .47, 0]); ring(b, Q.paper(), .92, .29, .014); },
    top(b) { b.add(K.lathe([[0, 0], [.02, .02], [.05, .16], [.3, .42], [.36, .56], [.3, .68], [.12, .74], [.07, .78], [.07, .95], [0, .97]], 40), Q.wood(), O3); for (const [y, r, c] of [[.45, .325, 0xd8342e], [.54, .36, 0xf0b428], [.62, .345, 0x2f8a4a]]) ring(b, M.satin(c), y, r - .008, .016); B(b, M.steel(), [0, .02, 0], .026); },
    pencil(b) { b.add(new T.CylinderGeometry(.045, .045, .7, 6), Q.pale(), [-.02, .045, 0], [0, 0, HP]).add(new T.CylinderGeometry(.047, .047, .5, 6), M.satin(0xf0a820), [-.02, .047, 0], [0, 0, HP]).add(new T.ConeGeometry(.044, .13, 18), Q.pale(), [.39, .045, 0], [0, 0, -HP]).add(new T.ConeGeometry(.016, .045, 12), M.matte(0x2a2c30), [.444, .045, 0], [0, 0, -HP]); },
    marble(b) { B(b, Q.glass(), [0, .5, 0], .5); B(b, Q.rim(), [0, .5, 0], [.12, .34, .2], [.4, .3, .5]); B(b, M.satin(0x2f7fd8), [0, .5, 0], [.05, .38, .22], [.5, .8, .4]); B(b, M.satin(0xf0a028), [0, .5, 0], [.22, .38, .05], [.2, .5, -.4]); },
    bottle(b) { b.add(K.lathe([[0, 0], [.13, 0], [.155, .03], [.155, .2], [.143, .24], [.155, .28], [.155, .46], [.143, .5], [.155, .54], [.14, .66], [.06, .8], [.055, .88], [.05, .88], [0, .88]], 40), Q.clear(), O3).add(K.cyl(.068, .068, .1, 28), M.satin(0x2f6fd0), [0, .92, 0]).add(new T.CylinderGeometry(.158, .158, .15, 40, 1, true), M.satin(0xe8f4fc), [0, .37, 0]); },
    glassbottle(b) { b.add(K.lathe([[0, .04], [.12, .04], [.15, 0], [.165, .04], [.165, .5], [.15, .6], [.065, .74], [.06, .86], [0, .86]], 44), Q.glass(), O3).add(K.cyl(.16, .16, .03, 40), Q.rim(), [0, .02, 0]); ring(b, Q.rim(), .85, .066, .012); ring(b, Q.rim(), .52, .163, .006); b.add(K.cyl(.062, .062, .09, 28), M.satin(0xe8e4d8), [0, .9, 0]); b.add(K.cyl(.012, .012, .52, 8), M.shell(0xffffff), [-.11, .3, .11]); },
    steelbottle(b) { b.add(K.lathe([[0, 0], [.14, 0], [.16, .02], [.16, .56], [.14, .66], [.08, .74], [.08, .8], [0, .8]], 44), Q.steel(), O3).add(K.cyl(.095, .1, .14, 32), M.satin(0x23303c), [0, .85, 0]).add(new T.TorusGeometry(.05, .014, 10, 30), M.satin(0x23303c), [0, .94, 0]); ring(b, M.satin(0x2f8a4a), .5, .158, .012); ring(b, M.satin(0x2f8a4a), .12, .158, .012); },
    ball(b) { B(b, Q.red(), [0, .5, 0], .5); for (const r of [0, 1.05, 2.1]) b.add(new T.TorusGeometry(.496, .012, 8, 60), M.satin(0xf4d23c), [0, .5, 0], [0, r, 0]); },
    steelball(b) { B(b, Q.steel(), [0, .5, 0], .5); },
    eraser(b) { b.add(K.rbox(.56, .24, .34, .05), M.satin(0xf4f0ea), [.2, .12, 0]).add(K.rbox(.5, .25, .35, .03), M.satin(0x2f7fd0), [-.2, .125, 0]); },
    rubberball(b) { B(b, Q.red(), [0, 0, 0], .5); b.add(new T.TorusGeometry(.5, .03, 8, 60), M.satin(0xf4d23c), O3, [HP, .3, 0]); },
    cricketball(b) { B(b, M.paint(0x9a1a20), [0, 0, 0], .5); for (const x of [-.045, 0, .045]) b.add(new T.TorusGeometry(Math.sqrt(.253 - x * x), .011, 6, 70), M.matte(0xf4ead4), [0, 0, 0].map((v, i) => i === 2 ? x : v), O3); },
    clothball(b) { B(b, M.cloth(0x3f7fc0), [0, 0, 0], .5); [[0, 0], [1.1, .4], [2, 1], [.6, 2]].forEach(([x, y], i) => b.add(new T.TorusGeometry(.488, .05, 8, 50), M.cloth([0xe8c040, 0xd85a7a, 0x5fae5a, 0xe8c040][i]), O3, [x, y, 0])); },
    woodball(b) { B(b, Q.wood(), [0, 0, 0], .5); for (const [y, r] of [[-.3, .4], [-.12, .485], [.08, .492], [.27, .42]]) b.add(new T.TorusGeometry(r, .006, 6, 50).rotateX(HP), M.matte(0x7a4a20), [0, y, 0]); },
    diya(b) { b.add(K.lathe([[0, 0], [.2, 0], [.3, .06], [.42, .22], [.44, .26], [.4, .26], [.28, .12], [0, .09]], 40), Q.mud(), O3, O3, [1, 1.1, 1]).add(new T.ConeGeometry(.1, .2, 16), Q.mud(), [.44, .2, 0], [0, 0, -1.1]); },
    mudcup(b) { b.add(K.lathe([[0, 0], [.2, 0], [.215, .04], [.26, .5], [.3, .84], [.33, .9], [.31, .93], [.275, .86], [.19, .07], [0, .07]], 40), Q.mud(), O3); for (const y of [.3, .5]) ring(b, Q.mud(), y, .235 + (y - .3) * .13, .013); },
    mudpot(b) { b.add(K.lathe([[0, 0], [.2, 0], [.36, .12], [.47, .34], [.46, .52], [.34, .7], [.2, .77], [.19, .84], [.27, .92], [.25, .94], [.15, .86], [.15, .8], [0, .8]], 48), Q.mud(), O3); for (const y of [.34, .4]) ring(b, Q.mud(), y, .47, .012); }
  };
  const C = {};
  LAB.stuff = (root, name, pos = O3, size = 1, rot = O3) => { if (!C[name]) { const b = new K.Batch(), g = new T.Group(); X[name](b); b.build(g); C[name] = g; } const g = C[name].clone(); g.position.set(...pos); g.scale.setScalar(size); g.rotation.set(...rot); if (root) root.add(g); return g; };
  /* Small plate with one line of text. put(text, background, text colour) */
  LAB.label3 = (root, pos, w = .2, h = .05, rx = 0, px = 420) => { const s = K.screen(w, h, px); s.position.set(...pos); s.rotation.x = rx; root.add(s); s.put = (t, bg = '#0d2b45', fg = '#ffffff') => { s.visible = !!t; if (t) s.set([t, bg, fg].join(), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.font = `800 ${Math.min(H * .72, W * 1.6 / Math.max(3, String(t).length))}px system-ui,sans-serif`; g.textBaseline = 'middle'; g.fillText(t, W / 2, H * .54); }); }; return s; };
  /* Board with rows [name, value, colour] */
  LAB.rows3 = (m, key, title, rows) => m.set(key, (g, W, H) => { g.fillStyle = '#06131f'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 ${H * .1}px system-ui,sans-serif`; g.fillText(title, W / 2, H * .14); const n = rows.length, h = .78 / n; rows.forEach(([a, v, c], i) => { const y = H * (.2 + i * h); g.fillStyle = '#10293e'; g.fillRect(W * .04, y, W * .92, H * h * .88); const f = Math.min(H * h * .34, W * .075); g.textAlign = 'left'; g.fillStyle = '#bcd3e4'; g.font = `600 ${Math.min(f, W * 1.62 / a.length)}px system-ui,sans-serif`; g.fillText(a, W * .08, y + H * h * .36); g.fillStyle = c || '#ffffff'; g.font = `800 ${f * 1.15}px system-ui,sans-serif`; g.fillText(v, W * .08, y + H * h * .76); }); });
  /* The same board with name and value on one line */
  LAB.line3 = (m, key, title, rows) => m.set(key, (g, W, H) => { g.fillStyle = '#06131f'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 ${H * .115}px system-ui,sans-serif`; g.fillText(title, W / 2, H * .15); const n = rows.length, h = .78 / n; rows.forEach(([a, v, c], i) => { const y = H * (.2 + i * h), f = Math.min(H * h * .56, W * .078); g.fillStyle = '#12304a'; g.fillRect(W * .03, y, W * .94, H * h * .88); g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.font = `700 ${f}px system-ui,sans-serif`; g.fillText(a, W * .06, y + H * h * .62); g.textAlign = 'right'; g.fillStyle = c || '#ffd35a'; g.font = `800 ${f}px system-ui,sans-serif`; g.fillText(v, W * .94, y + H * h * .62); }); });
  /* Bars with large text: [name, value or 0, colour] */
  LAB.bars3 = (m, key, title, max, L) => m.set(key, (g, W, H) => { g.fillStyle = '#06131f'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `800 ${Math.min(H * .115, W * 1.75 / title.length)}px system-ui,sans-serif`; g.fillText(title, W / 2, H * .15); const n = L.length, w = W * .94 / n, f = Math.min(H * .12, w * .34); L.forEach(([a, v, c], i) => { const x = W * .03 + (i + .5) * w, h = H * .52 * Math.min(1, v / max); if (v) { g.fillStyle = c; g.fillRect(x - w * .3, H * .85 - h, w * .6, h); } g.fillStyle = v ? '#ffffff' : '#7f9bb0'; g.font = `800 ${f}px system-ui,sans-serif`; g.fillText(v ? String(v) : '?', x, H * .83 - h); g.fillStyle = '#bcd3e4'; g.font = `700 ${f}px system-ui,sans-serif`; g.fillText(a, x, H * .96); }); g.fillStyle = '#5b7690'; g.fillRect(W * .03, H * .85, W * .94, 3); });
  /* Child, 1 high, looks to the viewer. o = { shirt, legs, skin, skirt, long }. The arms hang at the shoulders: g.arm[0] is on the left side of the picture; rotation.z lifts them */
  LAB.child3 = (root, pos, size = .5, o = {}) => {
    const g = new T.Group(), b = new K.Batch(), sk = M.skin(o.skin || 0xb07448), sh = new T.MeshStandardMaterial({ color: o.shirt || 0xf0b428, roughness: .9 }), lg = M.cloth(o.legs || 0x2f4a7a), hr = M.satin(0x18100c), wh = M.satin(0xf8f8f4), bk = M.satin(0x120c0a);
    for (const x of [-.055, .055]) b.add(K.cyl(.036, .03, .36, 18), o.skirt ? sk : lg, [x, .2, 0]).add(K.rbox(.075, .05, .13, .024), M.satin(0x3a2a22), [x, .026, .02]);
    if (o.skirt) b.add(K.lathe([[0, .3], [.16, .28], [.165, .29], [.1, .5], [0, .5]], 32), lg, O3, O3, [1, 1, .75]); else b.add(K.rbox(.2, .12, .13, .05), lg, [0, .4, 0]);
    b.add(K.cyl(.034, .038, .07, 18), sk, [0, .715, 0]); B(b, sk, [0, .835, 0], [.105, .12, .105]); b.add(new T.SphereGeometry(.114, 34, 18, 0, 7, 0, 1.45), hr, [0, .845, -.008], [-.42, 0, 0], [1, 1.08, 1.02]); for (const x of [-.106, .106]) B(b, sk, [x, .83, 0], [.018, .03, .02]);
    for (const x of [-.04, .04]) { B(b, wh, [x, .845, .093], [.02, .016, .012]); B(b, bk, [x, .844, .103], .009); b.add(K.box(.034, .005, .004), hr, [x, .874, .1]); } B(b, sk, [0, .82, .106], [.012, .016, .014]); b.add(new T.TorusGeometry(.03, .005, 8, 20, Math.PI), M.satin(0x8a2a2a), [0, .795, .094], [-.15, 0, Math.PI]);
    if (o.long) for (const x of [-.1, .1]) b.add(K.tube([[x, .87, -.04], [x * 1.35, .76, -.02], [x * 1.25, .62, .02]], .026, 20, 10), hr).add(new T.TorusGeometry(.026, .01, 8, 18).rotateX(HP), M.satin(0xd83a4a), [x * 1.32, .7, 0]);
    b.build(g); g.add(K.mesh(K.lathe([[0, .38], [.1, .38], [.112, .42], [.118, .58], [.1, .66], [.045, .7], [0, .7]], 34).scale(1, 1, .72), sh)); g.shirt = sh;
    g.arm = [-1, 1].map(k => { const a = new T.Group(); a.add(K.mesh(K.cyl(.034, .03, .13, 16), sh, [0, -.05, 0]), K.mesh(K.cyl(.025, .021, .17, 16), sk, [0, -.185, 0]), K.mesh(ball, sk, [0, -.285, 0])); a.children[2].scale.setScalar(.03); a.position.set(k * .118, .64, 0); a.rotation.z = k * .16; g.add(a); return a; });
    g.position.set(...pos); g.scale.setScalar(size); root.add(g); return g;
  };
})();

/* ===== models/healthy bodies: classroom, garden with a day, dog and hen ===== */
/* Lab 30706, load after 'stuff', 'eco' and 'therm'. Places 'school' (classroom, floor y = 0) and 'yard' (garden, ground y = 0; B.day(hour) sets sky and light).
   LAB.nb.flat(root, groups, material => material) joins many still models into few draw calls · LAB.nb.child(root, pos, size, o) = LAB.child3 for phones · LAB.nb.pet(root, 'dog' | 'hen' | 'goat') → group, looks to +x, about 1 long, stands on y = 0 */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, rnd = LAB.rnd, F = 'system-ui,sans-serif', O3 = [0, 0, 0], N = LAB.nb = {};
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, metalness: 0, envMapIntensity: .3 }, o)), basic = o => new T.MeshBasicMaterial(Object.assign({ toneMapped: false }, o));
  N.flat = (root, list, swap = m => m) => { const b = new K.Batch(), g = new T.Group(); for (const q of list) { q.updateMatrixWorld(true); q.traverse(e => { if (e.isMesh) b.add(e.geometry.clone().applyMatrix4(e.matrixWorld), swap(e.material, q), O3, O3, [1, 1, 1], !e.castShadow); }); } b.build(g); root.add(g); return g; };
  /* The child of LAB.child3 with about a tenth of the triangles: same size, same options, same arms */
  const ball = (a, z) => K.once('nbBall' + a, () => new T.SphereGeometry(1, a, z)), sun = K.once('nbSun', () => new T.SphereGeometry(1, 7, 5));
  N.child = (root, pos, size = .5, o = {}) => {
    const g = new T.Group(), b = new K.Batch(), sk = M.skin(o.skin || 0xb07448), sh = new T.MeshStandardMaterial({ color: o.shirt || 0xf0b428, roughness: .9 }), lg = M.cloth(o.legs || 0x2f4a7a), hr = M.satin(0x18100c), wh = M.satin(0xf8f8f4), bk = M.satin(0x120c0a), one = [1, 1, 1], put = (geo, m, p, r, rot = O3, no = false) => b.add(geo, m, p, rot, r, no);
    for (const x of [-.055, .055]) { b.add(K.cyl(.036, .03, .36, 9), o.skirt ? sk : lg, [x, .2, 0]); b.add(K.rbox(.075, .05, .13, .024, 1), M.satin(0x3a2a22), [x, .026, .02]); }
    if (o.skirt) b.add(K.lathe([[0, .3], [.16, .28], [.165, .29], [.1, .5], [0, .5]], 18), lg, O3, O3, [1, 1, .75]); else b.add(K.rbox(.2, .12, .13, .05, 1), lg, [0, .4, 0]);
    b.add(new T.CylinderGeometry(.034, .038, .07, 10, 1, true), sk, [0, .715, 0]); put(ball(20, 14), sk, [0, .835, 0], [.105, .12, .105]); b.add(new T.SphereGeometry(.114, 20, 9, 0, Math.PI * 2, 0, 1.45), hr, [0, .845, -.008], [-.42, 0, 0], [1, 1.08, 1.02]); for (const x of [-.106, .106]) put(sun, sk, [x, .83, 0], [.018, .03, .02]);
    for (const x of [-.04, .04]) { put(ball(10, 7), wh, [x, .845, .093], [.02, .016, .012], O3, true); put(sun, bk, [x, .844, .103], [.009, .009, .009], O3, true); b.add(K.box(.034, .005, .004), hr, [x, .874, .1]); } put(sun, sk, [0, .82, .106], [.012, .016, .014]); b.add(new T.TorusGeometry(.03, .005, 4, 8, Math.PI), M.satin(0x8a2a2a), [0, .795, .094], [-.15, 0, Math.PI], one, true);
    if (o.long) for (const x of [-.1, .1]) b.add(K.tube([[x, .87, -.04], [x * 1.35, .76, -.02], [x * 1.25, .62, .02]], .026, 7, 7), hr).add(new T.TorusGeometry(.026, .01, 5, 9).rotateX(HP), M.satin(0xd83a4a), [x * 1.32, .7, 0], O3, one, true);
    b.build(g); g.add(K.mesh(K.lathe([[0, .38], [.1, .38], [.112, .42], [.118, .58], [.1, .66], [.045, .7], [0, .7]], 18).scale(1, 1, .72), sh)); g.shirt = sh;
    g.arm = [-1, 1].map(k => { const a = new T.Group(); a.add(K.mesh(K.cyl(.034, .03, .13, 9), sh, [0, -.05, 0]), K.mesh(K.cyl(.025, .021, .17, 9), sk, [0, -.185, 0]), K.mesh(ball(10, 7), sk, [0, -.285, 0])); a.children[2].scale.setScalar(.03); a.position.set(k * .118, .64, 0); a.rotation.z = k * .16; g.add(a); return a; });
    g.position.set(...pos); g.scale.setScalar(size); root.add(g); return g;
  };
  /* Height for touch.y when the picture shows sky: a finger above the horizon never meets the ground, so a plane high above is used there. LAB.onZ works with both. */
  const ray = new T.Raycaster(), at = new T.Vector2(); let px = 0, py = 0; for (const k of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(k, e => { px = e.clientX; py = e.clientY; }, true);
  N.skyY = () => { const r = document.getElementById('gl').getBoundingClientRect(); at.set((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2); ray.setFromCamera(at, LAB.engine.controls.object); return ray.ray.direction.y > -.002 ? 40 : 0; };
  const old = LAB.where; LAB.where = (name, span, ...a) => name === 'school' ? (LAB.bright = true, school(span)) : name === 'yard' ? (LAB.bright = true, yard(span)) : old(name, span, ...a);
  const open = span => { const S = LAB.engine.stage(span), g = new T.Group(); S.root.add(g); return { scene: S.scene, root: S.root, s0: { root: S.root }, g, b: new K.Batch(), S }; };

  /* ---------- classroom ---------- */
  function school(span) {
    const B = open(span), { root, S, b } = B, Z = -1.05; S.scene.background = new T.Color(0xe6dcc4);
    S.scene.traverse(q => { if (q.isHemisphereLight) { q.color.setHex(0xfffaf0); q.groundColor.setHex(0x8a7a60); q.intensity = .55; } if (q.isDirectionalLight) { if (q.castShadow) { q.color.setHex(0xfff0d8); q.intensity = 1.2; } else q.intensity = .2; } });
    const floor = K.canvasTex(1024, 1024, (c, w, h) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const v = Math.round(12 * rnd(i * 13 + j, 4)); c.fillStyle = (i + j) % 2 ? `rgb(${176 + v},${150 + v},${118 + v})` : `rgb(${192 + v},${168 + v},${136 + v})`; c.fillRect(i * w / 12, j * h / 12, w / 12 + 1, h / 12 + 1); } });
    const fl = K.mesh(new T.PlaneGeometry(5, 5).rotateX(-HP), std(0xffffff, { map: floor, roughness: .7 }), [0, -.002, .6], null, false); fl.receiveShadow = true; root.add(fl);
    const wall = K.mesh(new T.PlaneGeometry(9, 3), std(0xf0e6cc), [0, 1.5, Z], null, false), low = K.mesh(new T.PlaneGeometry(9, .42), std(0x4f8fae), [0, .21, Z + .003], null, false); wall.receiveShadow = low.receiveShadow = true; root.add(wall, low); b.add(K.box(9, .022, .02), std(0x2f6484), [0, .43, Z + .01]);
    const chalk = K.canvasTex(1100, 460, (c, w, h) => { c.fillStyle = '#1f4a38'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${.012 + .02 * rnd(i, 3)})`; c.fillRect(rnd(i, 1) * w, rnd(i, 2) * h, 200, 26); } c.fillStyle = '#f4f8ee'; c.textAlign = 'center'; c.font = `700 92px ${F}`; c.fillText('Class 6', w / 2, 120); c.font = `600 62px ${F}`; c.fillText('10 healthy children', w / 2, 230); c.fillStyle = '#ffe27a'; c.fillText('measured at 10 in the morning', w / 2, 330); });
    root.add(K.mesh(new T.PlaneGeometry(1.32, .55), std(0xffffff, { map: chalk, roughness: .95 }), [0, .84, Z + .014], null, false)); b.add(K.box(1.39, .62, .012), std(0x8a5a30), [0, .84, Z + .005]).add(K.box(1.39, .02, .05), std(0x8a5a30), [0, .53, Z + .03]);
    const view = K.canvasTex(400, 460, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#7fc0ee'); q.addColorStop(1, '#e4f3fa'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = '#7fb45a'; c.fillRect(0, h * .75, w, h); for (let i = 0; i < 20; i++) { c.fillStyle = ['#4f8a38', '#5f9c44', '#3f7a30'][i % 3]; c.beginPath(); c.arc(rnd(i, 1) * w, h * (.52 + .2 * rnd(i, 2)), 24 + 26 * rnd(i, 3), 0, 7); c.fill(); } }), wh = std(0xffffff);
    for (const x of [-1.25, 1.25]) { root.add(K.mesh(new T.PlaneGeometry(.6, .7), basic({ map: view }), [x, .88, Z + .008], null, false)); for (const u of [-.3, 0, .3]) b.add(K.box(.024, .74, .03), wh, [x + u, .88, Z + .02]); for (const y of [.52, .88, 1.24]) b.add(K.box(.64, .024, .03), wh, [x, y, Z + .02]); }
    return B;
  }

  /* ---------- garden with a whole day ---------- */
  function yard(span) {
    const B = open(span), { root, S, b } = B, fog = new T.Fog(0xb6d8ee, 8, 46); S.scene.fog = fog; S.scene.background = new T.Color(0xb6d8ee); let hemi, sun, back;
    S.scene.traverse(q => { if (q.isHemisphereLight) { hemi = q; q.color.setHex(0xcfe6ff); q.groundColor.setHex(0x6a6a48); } if (q.isDirectionalLight) { if (q.castShadow) sun = q; else back = q; } }); back.intensity = .16;
    const sky = K.canvasTex(512, 256, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2f86dc'); q.addColorStop(.5, '#b4dcf6'); q.addColorStop(1, '#b4dcf6'); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) { const x = rnd(i, 1) * w, y = h * (.33 + .1 * rnd(i, 2)), r = 6 + 12 * rnd(i, 3), p = c.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, 'rgba(255,255,255,.4)'); p.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = p; c.fillRect(x - r, y - r, 2 * r, 2 * r); } });
    const dm = new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false, depthWrite: false }), dome = new T.Mesh(new T.SphereGeometry(60, 32, 20), dm); dome.renderOrder = -10; root.add(dome);
    root.add(LAB.land(-18, 18, -22, 5, 84, 60, () => -.01, (x, z) => { const n = LAB.noise.fbm(x * 1.6, z * 1.6); return n > .5 ? 0x5f9c3c : n > .42 ? 0x528c34 : 0x467e2e; }));
    const wd = std(0x8a6238); for (let i = -9; i <= 9; i++) b.add(K.rbox(.07, .26, .016, .006), wd, [i * .16, .13, -1.3]).add(new T.ConeGeometry(.042, .05, 4).rotateY(HP / 2), wd, [i * .16, .28, -1.3], O3, [1, 1, .3]); b.add(K.box(3.1, .022, .012), wd, [0, .09, -1.31]).add(K.box(3.1, .022, .012), wd, [0, .2, -1.31]);
    [[-3.4, 0xe8d8b8, 0x9a4a30], [3.6, 0xdce4d0, 0x5a6066]].forEach(([x, c, r]) => b.add(K.box(1.5, .8, 1), std(c), [x, .4, -7.4]).add(new T.CylinderGeometry(.001, 1.2, .55, 4).rotateY(Math.PI / 4), std(r), [x, 1.06, -7.4]).add(K.box(.28, .5, .02), std(0x5a3a24), [x + .3, .25, -6.89]).add(K.box(.3, .26, .02), std(0x9cc4dc), [x - .35, .42, -6.89]));
    const C = [0xe0392e, 0xf2b51d, 0xe86aa0, 0xf6efe0]; for (let i = 0; i < 26; i++) { const x = (rnd(i, 8) - .5) * 2.8, z = -1.12 - .1 * rnd(i, 9); b.add(K.cyl(.004, .005, .07, 6), std2(0x3f7a30), [x, .03, z]).add(new T.SphereGeometry(.02, 10, 8), std2(C[i % 4]), [x, .075, z]); }
    const L = []; for (let i = 0; i < 80; i++) { const x = (rnd(i, 4) - .5) * 30, z = -7 - 8 * rnd(i, 5); if (z > -8.6 && [-3.4, 3.6].some(q => Math.abs(x - q) < 1.4)) continue; L.push([x, -.02, z, .55 + .5 * rnd(i, 6), i]); } LAB.wood(root, 'leaf', L); root.children.slice(-2).forEach(q => { q.castShadow = false; }); // far away: their shadow is never seen
    const cl = (a, z, u) => new T.Color(a).lerp(new T.Color(z), K.clamp(u, 0, 1)), Q = { day: 0xffffff, low: 0xffc8b0, night: 0x24365e };
    /* hour 5 to 21; the Sun is up from 6 to 18.5 */
    B.day = h => { const e = Math.sin(Math.PI * (h - 6) / 12.5), up = h > 6 && h < 18.5 ? e : -Math.min(1, Math.min(Math.abs(h - 6), Math.abs(h - 18.5)) / 1.2), c = up > 0 ? cl(Q.low, Q.day, up / .2) : cl(Q.low, Q.night, -up * 1.1); dm.color.copy(c); fog.color.setHex(0xb6d8ee).multiply(c); S.scene.background.copy(fog.color); hemi.intensity = up > 0 ? .5 + .14 * up : .5 + .16 * up; sun.intensity = up > 0 ? .55 + .9 * Math.min(1, up * 1.6) : .55 + .28 * up; sun.color.copy(up > 0 ? cl(0xffc890, 0xfff0d6, up / .5) : cl(0xffc890, 0x9fb8ff, -up)); }; B.day(12); return B;
  }
  function std2(c) { return K.once('yard' + c, () => std(c)); }

  /* ---------- pets ---------- */
  const S1 = new T.SphereGeometry(1, 24, 16), LO = new T.SphereGeometry(1, 12, 8), Y = new T.Vector3(0, 1, 0), E = (b, m, p, r, rot = O3, g = S1) => b.add(g, m, p, rot, typeof r === 'number' ? [r, r, r] : r), dir = d => { const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3(...d).normalize())); return [e.x, e.y, e.z]; };
  const L = (b, m, p, q, r1, r2 = r1) => { const d = q.map((v, i) => v - p[i]); b.add(new T.CylinderGeometry(r2, r1, Math.hypot(...d), 14), m, p.map((v, i) => (v + q[i]) / 2), dir(d)); E(b, m, q, r2, O3, LO); E(b, m, p, r1, O3, LO); }, two = f => { f(1); f(-1); }, st = c => M.satin(c);
  const X = {
    dog(b) {
      const m = st(0xc8883e), w = st(0xf4e8d2), d = st(0x7a4a20), k0 = st(0x15100c); E(b, m, [0, .44, 0], [.3, .135, .125], [0, 0, .05]); E(b, m, [.2, .46, 0], [.15, .16, .135]); E(b, w, [.22, .39, 0], [.13, .12, .11]); E(b, m, [-.22, .44, 0], [.13, .13, .12]);
      L(b, m, [.26, .52, 0], [.38, .68, 0], .1, .085); E(b, m, [.43, .73, 0], [.125, .115, .11]); E(b, w, [.55, .685, 0], [.095, .055, .06], [0, 0, -.12]); E(b, k0, [.64, .7, 0], [.024, .02, .028], O3, LO); E(b, st(0xd8606a), [.56, .632, 0], [.05, .012, .03], [0, 0, -.2], LO);
      two(k => { E(b, d, [.38, .75, k * .115], [.05, .1, .026], [k * .22, 0, .2]); E(b, k0, [.525, .765, k * .058], .019, O3, LO); E(b, st(0xffffff), [.538, .772, k * .062], .006, O3, LO); for (const [x, q] of [[.22, .02], [-.24, -.05]]) { L(b, m, [x, .4, k * .075], [x + q, .2, k * .08], .055, .036); L(b, m, [x + q, .2, k * .08], [x + .01, .04, k * .08], .035, .03); E(b, w, [x + .035, .028, k * .08], [.05, .028, .036], O3, LO); } });
      b.add(K.tube([[-.32, .5, 0], [-.44, .6, 0], [-.45, .74, .01], [-.36, .8, .02]], .032, 24, 10, false, .5), m, O3); E(b, w, [-.355, .803, .02], .034, O3, LO); b.add(new T.TorusGeometry(.098, .018, 10, 30), st(0xd8342e), [.325, .605, 0], [HP, .64, 0]);
    },
    hen(b) {
      const m = st(0xb8581e), d = st(0x6a2c10), l = st(0xd88a3a), r = st(0xd8201c), y = st(0xf0b020), k0 = st(0x15100c); E(b, m, [0, .42, 0], [.27, .2, .185], [0, 0, .18]); E(b, m, [.13, .46, 0], [.17, .2, .16]); E(b, l, [.2, .42, 0], [.12, .15, .12]);
      L(b, m, [.18, .56, 0], [.26, .74, 0], .12, .075); L(b, l, [.2, .54, 0], [.262, .7, 0], .115, .08); E(b, m, [.28, .79, 0], [.085, .08, .075]); b.add(new T.ConeGeometry(.034, .1, 12), y, [.4, .78, 0], [0, 0, -HP - .15]); [[.24, .88, .036], [.285, .892, .042], [.33, .872, .034]].forEach(q => E(b, r, [q[0], q[1], 0], [q[2] * .8, q[2] * 1.2, .016], O3, LO)); two(k => { E(b, r, [.345, .715, k * .02], [.018, .038, .014], O3, LO); E(b, k0, [.325, .805, k * .062], .0145, O3, LO);
        E(b, d, [-.05, .44, k * .165], [.19, .12, .045], [0, k * .1, .28]); E(b, m, [-.02, .47, k * .185], [.13, .07, .03], [0, k * .1, .28]); L(b, y, [.02, .27, k * .075], [.03, .03, k * .08], .021, .017); for (const a of [-.5, 0, .5]) L(b, y, [.03, .018, k * .08], [.03 + .1 * Math.cos(a), .012, k * .08 + .1 * Math.sin(a)], .015, .008); L(b, y, [.03, .018, k * .08], [-.03, .012, k * .08], .013, .008); });
      for (let i = -2; i <= 2; i++) E(b, i % 2 ? d : m, [-.32 - .02 * (2 - Math.abs(i)), .58 + .02 * (2 - Math.abs(i)), i * .035], [.05, .17, .022], [i * .12, 0, .55]);
    }
  }, C = {};
  N.pet = (root, name) => { if (name === 'goat') return LAB.eco(root, 'goat', [0, 0, 0], 1, 0); if (!C[name]) { const b = new K.Batch(); X[name](b); C[name] = b.build(new T.Group()); } const g = C[name].clone(); root.add(g); return g; };
})();

/* ===== models/components of food: foods, numbers for 100 g, children at work ===== */
/* Lab 30302. Load after 'stuff'.
   LAB.nu.D[food] = { n: name, e: energy in kcal, c, p, f: grams of carbohydrates, proteins, fats, j: jobs ('e' energy, 'b' building, 'v' protection) } for 100 g, rounded Indian food tables; .4 stands for "less than 1 g"
   LAB.nu.food(root, name, [x, y, z], size) → group on y = 0, about 1 wide at size 1
   LAB.nu.kid(root, pos, size, { shirt, legs, skin, long }) = child 1 high with arms g.arm and legs g.leg that turn; g.plaster on the knee
   LAB.nu.germ(root) funny germ · LAB.nu.plate(b, x, y, z, r, colour) · LAB.nu.stool(b, x, z, r, h, colour) */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, TP = Math.PI * 2, O3 = [0, 0, 0], rnd = LAB.rnd, N = LAB.nu = {};
  const std = (c, r = .7, o) => K.once('nu' + c + r + (o ? 'd' : ''), () => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0, envMapIntensity: .35 }, o)));
  N.D = {
    rice: { n: 'rice', e: 350, c: 78, p: 7, f: .4, j: 'e' }, roti: { n: 'roti', j: 'e' }, potato: { n: 'potato', e: 90, c: 20, p: 2, f: .4, j: 'e' }, banana: { n: 'banana', e: 100, c: 25, p: 1, f: .4, j: 'e' }, ghee: { n: 'ghee', e: 900, c: 0, p: 0, f: 100, j: 'e' },
    dal: { n: 'dal', e: 330, c: 60, p: 23, f: 1, j: 'b' }, paneer: { n: 'paneer', e: 260, c: 2, p: 18, f: 20, j: 'b' }, egg: { n: 'egg', e: 150, c: 1, p: 13, f: 11, j: 'b' }, fish: { n: 'fish', c: 0, p: 18, f: 2, j: 'b' }, soya: { n: 'soya bean', e: 400, c: 20, p: 38, f: 20, j: 'b' }, milk: { n: 'milk', e: 70, c: 5, p: 3, f: 4, j: 'bv' },
    nut: { n: 'groundnut', e: 550, c: 25, p: 25, f: 40, j: 'eb' }, amla: { n: 'amla', c: 14, p: 1, f: .4, j: 'v' }, guava: { n: 'guava', j: 'v' }, orange: { n: 'orange', j: 'v' }, carrot: { n: 'carrot', j: 'v' }, palak: { n: 'palak', j: 'v' }, papaya: { n: 'papaya', j: 'v' }, apple: { n: 'apple', e: 55, j: 'v' }, lemon: { n: 'lemon', j: 'v' }
  };
  const ball = (a = 22, c = 14) => K.once('nuB' + a, () => new T.SphereGeometry(1, a, c)), grainG = K.once('nuG', () => new T.SphereGeometry(1, 6, 4)), B = (b, m, p, r, rot = O3, g = ball()) => b.add(g, m, p, rot, typeof r === 'number' ? [r, r, r] : r);
  /* Round body along a line with its own thickness at every place */
  const sweep = (P, r, n = 26, k = 12) => { const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, n, 1, k), a = g.attributes.position, v = new T.Vector3(); for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), z = r(i / n); for (let j = 0; j <= k; j++) { const id = i * (k + 1) + j; v.fromBufferAttribute(a, id).sub(q).multiplyScalar(z).add(q); a.setXYZ(id, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
  const bowl = (b, c, k = 1) => b.add(K.lathe([[0, 0], [.22, 0], [.24, .03], [.41, .18], [.48, .33], [.5, .36], [.47, .36], [.4, .22], [.2, .06], [0, .06]], 30), std(c, .45), O3, O3, [k, k, k]);
  const dome = (b, m, y = .32, h = .12, r = .455) => b.add(new T.SphereGeometry(1, 26, 7, 0, TP, 0, HP), m, [0, y, 0], O3, [r, h, r]);
  const grains = (b, m, n, z, y = .33, h = .13, r = .42) => { for (let i = 0; i < n; i++) { const a = i * 2.39996, q = r * Math.sqrt((i + .5) / n); b.add(grainG, m, [q * Math.cos(a), y + h * (1 - (q / r) ** 2) * .95, q * Math.sin(a)], [rnd(i, 1) * 2 - 1, rnd(i, 2) * 6, rnd(i, 3) * 2 - 1], z, true); } };
  const leafS = (w, h) => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w, h * .1, w * .8, h * .75, 0, h); s.bezierCurveTo(-w * .8, h * .75, -w, h * .1, 0, 0); return new T.ShapeGeometry(s, 8); };
  const G2 = { side: T.DoubleSide };
  const X = {
    rice(b) { bowl(b, 0x1f7a8a); dome(b, std(0xf4f0e2, .85), .32, .17); grains(b, std(0xfffdf4, .7), 80, [.022, .02, .052], .34, .165); },
    roti(b) { const m = std(0xe0b878, .9), d = std(0x9a5f2c, .95); for (let i = 0; i < 3; i++) b.add(K.cyl(.46, .47, .035, 34), m, [.02 * (i - 1), .03 + i * .042, .015 * i], [.02 * i, i, 0]); for (let i = 0; i < 15; i++) { const a = i * 2.4, q = .4 * Math.sqrt((i + .4) / 15), z = .025 + .03 * rnd(i, 5); b.add(K.cyl(1, 1, .006, 12), d, [q * Math.cos(a) + .02, .134, q * Math.sin(a) + .03], O3, [z, 1, z * .75], true); } },
    potato(b) { const m = std(0xb98a4e, .9), e = std(0x7a5528, .95); B(b, m, [0, .3, 0], [.45, .3, .33], [.1, .3, .08]); B(b, m, [.16, .32, .02], [.29, .25, .29]); for (const [x, y, z] of [[-.2, .42, .24], [.1, .5, .22], [.3, .3, .25], [-.05, .27, .325], [-.34, .3, .17]]) B(b, e, [x, y, z], [.03, .016, .02], O3, grainG); },
    banana(b) { const y = std(0xf4cc2a, .55), d = std(0x5a4020, .9), r = u => u < .1 ? .035 + .6 * u : u > .9 ? .035 + .75 * (1 - u) : .1 + .035 * Math.sin(Math.PI * (u - .1) / .8); for (const k of [0, 1]) { const z = k ? -.13 : .1, h = k ? .05 : 0, P = [[-.5, .36 + h, z * .5], [-.36, .2 + h, z], [-.1, .11 + h, z * 1.3], [.18, .13 + h, z * 1.3], [.4, .28 + h, z * 1.1], [.5, .42 + h, z]]; b.add(sweep(P, r, 24, 8), y, O3); B(b, d, P[5], .04, O3, grainG); } B(b, d, [-.5, .39, 0], [.045, .05, .07], O3, grainG); },
    ghee(b) { bowl(b, 0xb8742c); b.add(K.cyl(.455, .45, .02, 30), std(0xf6c02e, .18), [0, .31, 0]); B(b, std(0xfadb78, .4), [.08, .32, .06], [.2, .06, .16]); B(b, std(0xfadb78, .4), [-.18, .32, -.1], [.13, .04, .11]); },
    dal(b) { bowl(b, 0x2f5fa8); dome(b, std(0xd89018, .85), .31, .14); grains(b, std(0xf4b42e, .6), 80, [.036, .02, .036], .33, .14); },
    soya(b) { bowl(b, 0x7a3a86); dome(b, std(0xc0a068, .85), .31, .13); grains(b, std(0xecd49a, .5), 56, [.05, .044, .044], .335, .13); },
    nut(b) { bowl(b, 0x2f7a4a); dome(b, std(0x8a4a2a, .85), .31, .13); grains(b, std(0xc8764a, .6), 50, [.056, .038, .038], .335, .13); const s = std(0xdcb478, .9); for (const [x, z, a] of [[.05, .1, .5], [-.16, -.1, 2.2]]) { B(b, s, [x - .06 * Math.cos(a), .48, z + .06 * Math.sin(a)], [.085, .06, .065], [0, a, 0], ball(12, 8)); B(b, s, [x + .06 * Math.cos(a), .48, z - .06 * Math.sin(a)], [.085, .065, .07], [0, a, 0], ball(12, 8)); } },
    paneer(b) { const m = std(0xfdf8ea, .75); b.add(K.rbox(.62, .3, .46, .04), m, [-.1, .15, 0]).add(K.rbox(.13, .29, .46, .035), m, [.37, .15, .03], [0, 0, -.34]); },
    egg(b) { const w = std(0xecc398, .6); B(b, w, [-.2, .24, 0], [.21, .24, .21], [0, 0, .3], ball(20, 14)); B(b, w, [.22, .2, .06], [.27, .2, .2], [0, .5, 0], ball(20, 14)); },
    fish(b) { const m = std(0xd88a3a, .5), d = std(0x8a4a1c, .7), r = u => .02 + .17 * Math.sin(Math.PI * Math.pow(u, .72)); b.add(sweep([[-.48, .12, 0], [-.2, .13, .01], [.1, .12, 0], [.32, .11, 0]], r, 24, 14), m, O3, O3, [1, .75, 1.15]); const t = new T.Shape([[0, -.03], [.18, -.17], [.13, 0], [.18, .17], [0, .03]].map(p => new T.Vector2(...p))); b.add(new T.ExtrudeGeometry(t, { depth: .025, bevelEnabled: false }).rotateX(-HP), d, [.3, .075, 0]); for (const x of [-.18, -.04, .1]) b.add(K.box(.018, .012, .2), d, [x, .235 - (x > 0 ? .035 : 0), 0], [0, .35, 0], [1, 1, 1], true); B(b, std(0x1a1410, .3), [-.38, .165, .09], .02, O3, grainG); B(b, std(0xf4d63a, .5), [.05, .1, .3], [.1, .07, .06]); },
    milk(b) { b.add(K.cyl(.25, .19, .6, 26), std(0xffffff, .35), [0, .33, 0]).add(K.lathe([[0, 0], [.2, 0], [.29, .78], [.275, .78], [.2, .03], [0, .03]], 26), LAB.STUFF.glass(), O3); },
    amla(b) { const m = std(0xb8cc4a, .4), l = std(0x8aa02c, .5), d = std(0x6a5a2a, .9); for (const [x, y, z, r] of [[-.22, .21, .1, .22], [.23, .2, .12, .21], [.02, .2, -.24, .21]]) { B(b, m, [x, y, z], [r, r * .94, r]); for (let i = 0; i < 3; i++) b.add(new T.TorusGeometry(r * .985, r * .03, 4, 26), l, [x, y, z], [0, i * TP / 6, 0], [1, .95, 1], true); B(b, d, [x, y + r * .93, z], [.03, .02, .03], O3, grainG); } },
    guava(b) { const m = std(0xa8c850, .6), d = std(0x5a6a2a, .9); b.add(K.lathe([[0, 0], [.12, .01], [.32, .14], [.38, .34], [.32, .55], [.18, .7], [.07, .75], [0, .745]], 30), m, O3); b.add(K.cyl(.05, .035, .05, 8), d, [0, .765, 0]); b.add(leafS(.12, .34), std(0x3f8a34, .7, G2), [.02, .77, 0], [-1, .4, -.9]); },
    orange(b) { B(b, std(0xf4861c, .6), [0, .37, 0], [.4, .37, .4], O3, ball(28, 18)); B(b, std(0x4a7a2a, .8), [0, .735, 0], [.05, .02, .05], O3, grainG); b.add(leafS(.12, .34), std(0x2f7a34, .6, G2), [.02, .74, 0], [-1.1, .5, -.9]); },
    apple(b) { b.add(K.lathe([[0, .05], [.1, 0], [.24, .06], [.38, .28], [.4, .45], [.31, .64], [.14, .7], [.03, .63], [0, .62]], 30), std(0xc8242c, .35), O3); b.add(K.tube([[0, .62, 0], [.03, .74, 0], [.08, .82, 0]], .018, 6, 6), std(0x5a3a1c, .9), O3); b.add(leafS(.1, .28), std(0x3f8a34, .6, G2), [.03, .74, 0], [-1, .6, -1]); },
    lemon(b) { const m = std(0xf4e03a, .5); for (const [x, z, a] of [[-.2, .06, .5], [.22, -.05, -.6]]) { B(b, m, [x, .2, z], [.25, .2, .2], [0, a, 0]); for (const k of [-1, 1]) B(b, m, [x + k * .24 * Math.cos(a), .2, z - k * .24 * Math.sin(a)], .055, O3, ball(10, 6)); } },
    carrot(b) { const m = std(0xee6a1c, .6), g = std(0x3f9a3a, .8); for (const [z, h, q] of [[.13, .1, 0], [-.12, .1, .06], [.0, .24, -.05]]) { b.add(sweep([[-.5 + q, h - .02, z], [-.1 + q, h, z], [.28 + q, h, z]], u => .018 + .085 * Math.pow(u, .6) * (u > .95 ? .7 : 1), 16, 12), m, O3); for (let i = 0; i < 3; i++) b.add(K.tube([[.28 + q, h, z], [.4 + q, h + .06 + .03 * i, z + .05 * (i - 1)], [.52 + q, h + .04 + .08 * i, z + .1 * (i - 1)]], .016, 5, 5), g, O3); } },
    palak(b) { const m = std(0x2f8a34, .7, G2), l = std(0x3f9e3e, .7, G2), s = std(0x9ac46a, .7); for (let i = 0; i < 9; i++) { const a = (i - 4) * .17, y = .05 + .035 * (i % 3), q = i % 2 ? .52 : .62; b.add(leafS(.17, .48), i % 2 ? m : l, [.0 + .1 * Math.sin(a) - .05, y + .05, .05 + .3 * Math.sin(a) * .5], [-HP + .28, 0, 0].map((v, k) => k === 0 ? v : k === 2 ? -HP - a * .9 + .1 : 0), [1, q / .5, 1]); b.add(K.tube([[-.46, .06 + .02 * (i % 3), .03 * (i - 4) * .5], [-.05, y + .045, .02 * (i - 4)]], .014, 3, 5), s, O3); } b.add(new T.TorusGeometry(.085, .02, 6, 18).rotateY(HP), std(0xd8342e, .6), [-.28, .09, 0]); },
    papaya(b) { const e = [.5, .32, .3]; b.add(new T.SphereGeometry(1, 26, 14, 0, TP, HP, HP), std(0xe0a02a, .6), [0, .32, 0], [.35, 0, 0], e); b.add(new T.CircleGeometry(1, 34).rotateX(-HP), std(0xf4742c, .55), [0, .321, 0], [.35, 0, 0], e); b.add(new T.CircleGeometry(1, 26).rotateX(-HP), std(0xd85418, .7), [0, .327, .002], [.35, 0, 0], [.3, 1, .13], true); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + .4) / 26); const x = .25 * q * Math.cos(a), z = .095 * q * Math.sin(a); B(b, std(0x2a2420, .35), [x, .338 - z * .36, z], .026, O3, grainG); } }
  };
  const C = {}, build = k => { if (!C[k]) { const b = new K.Batch(), g = new T.Group(); X[k](b); b.build(g); C[k] = g; } return C[k]; };
  N.food = (root, name, pos = O3, size = .15) => { const g = build(name).clone(); g.position.set(...pos); g.scale.setScalar(size); if (root) root.add(g); return g; };
  N.plate = (b, x, y, z, r, c = 0xf4f1e8) => b.add(K.lathe([[0, .006], [r * .62, .006], [r * .7, .01], [r, .022], [r, .017], [r * .7, 0], [0, 0]], 40), std(c, .4), [x, y, z]);
  N.stool = (b, x, z, r, h, c) => { b.add(K.cyl(r, r * .97, .016, 36), std(c, .7), [x, h - .008, z]); for (let i = 0; i < 4; i++) { const a = i * HP + .78; b.add(K.cyl(.011, .008, h - .014, 8), std(0x7a4a24, .8), [x + r * .7 * Math.cos(a), (h - .014) / 2, z + r * .7 * Math.sin(a)]); } };

  /* Child of the garden lab (LAB.nb.child), with legs that can run */
  N.kid = (root, pos, size = .45, o = {}) => {
    const g = new T.Group(), b = new K.Batch(), sk = std(o.skin || 0xa86c42, .8), sh = std(o.shirt || 0xf0b428, .9), lg = std(o.legs || 0x2f4a7a, .9), hr = std(0x18100c, .6), wh = std(0xf8f8f4, .5), bk = std(0x120c0a, .5), one = [1, 1, 1];
    if (o.skirt) b.add(K.lathe([[0, .3], [.15, .27], [.155, .28], [.1, .46], [0, .46]], 20), lg, O3, O3, [1, 1, .78]); else b.add(K.rbox(.2, .12, .13, .05, 1), lg, [0, .4, 0]);
    b.add(new T.CylinderGeometry(.034, .038, .07, 10, 1, true), sk, [0, .715, 0]); B(b, sk, [0, .835, 0], [.105, .12, .105], O3, ball(20, 14)); b.add(new T.SphereGeometry(.114, 20, 9, 0, TP, 0, 1.45), hr, [0, .845, -.008], [-.42, 0, 0], [1, 1.08, 1.02]); for (const x of [-.106, .106]) B(b, sk, [x, .83, 0], [.018, .03, .02], O3, grainG);
    for (const x of [-.04, .04]) { b.add(ball(10, 7), wh, [x, .845, .093], O3, [.02, .016, .012], true).add(ball(10, 7), bk, [x, .844, .103], O3, [.009, .009, .009], true); b.add(K.box(.034, .005, .004), hr, [x, .874, .1]); } B(b, sk, [0, .82, .106], [.012, .016, .014], O3, grainG); b.add(new T.TorusGeometry(.03, .005, 4, 8, Math.PI), std(0x8a2a2a, .6), [0, .795, .094], [-.15, 0, Math.PI], one, true);
    if (o.long) for (const x of [-.1, .1]) b.add(K.tube([[x, .87, -.04], [x * 1.35, .76, -.02], [x * 1.25, .62, .02]], .026, 7, 7), hr).add(new T.TorusGeometry(.026, .01, 5, 9).rotateX(HP), std(0xd83a4a, .6), [x * 1.32, .7, 0], O3, one, true);
    b.add(K.lathe([[0, .38], [.1, .38], [.112, .42], [.118, .58], [.1, .66], [.045, .7], [0, .7]], 18).scale(1, 1, .72), sh); b.build(g);
    const limb = (p, L) => { const a = new T.Group(), q = new K.Batch(); L(q); q.build(a); a.position.set(...p); g.add(a); return a; };
    g.arm = [-1, 1].map(k => { const a = limb([k * .118, .64, 0], q => { q.add(K.cyl(.034, .03, .13, 9), sh, [0, -.05, 0]).add(K.cyl(.025, .021, .17, 9), sk, [0, -.185, 0]).add(ball(10, 7), sk, [0, -.285, 0], O3, [.03, .03, .03]); }); a.rotation.z = k * .16; return a; });
    g.leg = [-1, 1].map(k => limb([k * .055, .38, 0], q => { q.add(K.cyl(.032, .028, .34, 9), sk, [0, -.19, 0]).add(K.rbox(.075, .05, .13, .024, 1), std(0x3a2a22, .5), [0, -.354, .02]); if (!o.skirt) q.add(K.cyl(.05, .046, .15, 10), lg, [0, -.06, 0]); }));
    g.plaster = K.mesh(K.rbox(.052, .03, .008, .003, 1), std(0xffe2c4, .8), [0, -.2, .032]); g.plaster.add(K.mesh(K.box(.018, .018, .002), std(0xd8343a, .8), [0, 0, .005])); g.plaster.visible = false; g.leg[1].add(g.plaster);
    g.pose = (a0, a1, l0 = 0, l1 = 0, lift = .16) => { g.arm[0].rotation.set(a0, 0, -lift); g.arm[1].rotation.set(a1, 0, lift); g.leg[0].rotation.x = l0; g.leg[1].rotation.x = l1; };
    g.position.set(...pos); g.scale.setScalar(size); root.add(g); return g;
  };
  let germ; N.germ = root => { if (!germ) { germ = new T.Group(); const b = new K.Batch(), m = std(0x8a3ac0, .5), d = std(0x5a1a90, .6); B(b, m, O3, .7, O3, ball(16, 12)); for (let i = 0; i < 14; i++) { const y = 1 - 2 * (i + .5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.4, v = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)); if (v.z > .75) continue; const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v)); b.add(new T.ConeGeometry(.13, .4, 6), d, v.multiplyScalar(.82).toArray(), [e.x, e.y, e.z]); } for (const x of [-.24, .24]) { B(b, std(0xffffff, .4), [x, .14, .62], [.17, .19, .12], O3, ball(10, 7)); B(b, std(0x120c0a, .5), [x * .85, .12, .73], .07, O3, grainG); } b.add(K.box(.36, .06, .05), std(0x2a0a48, .7), [0, -.24, .66]); b.build(germ); } const g = germ.clone(); root.add(g); return g; };
})();

/* ===== hands-on: point at things in the sky, in space or on upright boards ===== */
/* Shared by the labs of chapter 12 (31201 to 31206). Load it with uses: [..., 'point', 'touch'].
   c10_touch.js meets the finger with a level plane at touch.y; a finger above the horizon never meets it. So write in the sim:
     touch: { get y() { return LAB.pt.y; }, grab(p, test) {...}, move(p) {...}, up(moved) {...}, tap(p) {...} }
   and inside grab / move / tap do not use p, but
     LAB.pt.onZ(z)            finger on the upright plane at depth z → Vector3 or null
     LAB.pt.onY(y)            finger on the level plane at height y → Vector3 or null (null above the horizon)
     LAB.pt.onBall(c, r)      finger on a ball with centre c and radius r → Vector3 or null (a globe, a Moon)
     LAB.pt.px(v)             distance on the screen in pixels between the finger and the scene point v ([x, y, z] or Vector3): the best test for small stars and planets
     LAB.pt.nearest(list, max = 34)   index of the point in the list nearest to the finger, or -1 if none is within max pixels */
(function () {
  const T = THREE, ray = new T.Raycaster(), at = new T.Vector2(), P = LAB.pt = { y: 0, x: 0, sy: 0 }, V = v => Array.isArray(v) ? new T.Vector3(...v) : v.clone(), box = () => document.getElementById('gl').getBoundingClientRect(), cam = () => LAB.engine.controls.object;
  const aim = () => { const r = box(); at.set((P.x - r.left) / r.width * 2 - 1, 1 - (P.sy - r.top) / r.height * 2); cam().updateMatrixWorld(); ray.setFromCamera(at, cam()); return ray.ray; };
  const hit = o => { const r = aim(), p = new T.Vector3(); return (o.isPlane ? r.intersectPlane(o, p) : r.intersectSphere(o, p)) ? p : null; };
  for (const k of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(k, e => { P.x = e.clientX; P.sy = e.clientY; if (!document.getElementById('gl') || !LAB.engine || !LAB.engine.controls) return; const c = cam().position.y, d = aim().direction.y; P.y = d > 0 ? c + 40 : c - 40; }, true);
  P.onZ = z => hit(new T.Plane(new T.Vector3(0, 0, 1), -z)); P.onY = y => hit(new T.Plane(new T.Vector3(0, 1, 0), -y)); P.onBall = (c, r) => hit(new T.Sphere(V(c), r));
  P.px = v => { const r = box(), q = V(v).project(cam()); return q.z > 1 ? 1e9 : Math.hypot(r.left + (q.x + 1) / 2 * r.width - P.x, r.top + (1 - q.y) / 2 * r.height - P.sy); };
  P.nearest = (L, max = 34) => { let b = -1, m = max; L.forEach((v, i) => { const d = v ? P.px(v) : 1e9; if (d < m) { m = d; b = i; } }); return b; };
})();

/* ===== models/plants of India and the places where they grow ===== */
/* Lab 30201. Load after 'stuff' and 'point', before 'touch'.
   LAB.fl.geo(name) one coloured geometry, about 1 high, stands on y = 0 (lotus and water lily: water level y = 0). Names: deodar pine rhododendron khejri cactus ker jackfruit banana pepper bamboo fern grass coconut mangrove creeper lotus lily bush tree giant
   LAB.fl.plant(root, name, size) → mesh with wilt(0..1, 'dry' | 'cold' | 'wet') · LAB.fl.many(root, name, n) → put([[x, y, z, size, turn]]) · LAB.fl.sky(kind) dome · places 'floraland' (six regions in one model), 'floraplain', 'florawalk' */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, rnd = LAB.rnd, F = LAB.fl = {}, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), mix = LAB.mix;
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .9, metalness: 0, envMapIntensity: .3 }, o));
  F.mat = () => K.once('floraMat', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .35, side: T.DoubleSide }));
  /* Collects coloured parts into one geometry */
  class Pen {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(g, col, pos = [0, 0, 0], rot = [0, 0, 0], sc = 1, flat = false) {
      const q = g.index ? g.toNonIndexed() : g.clone(), s = typeof sc === 'number' ? [sc, sc, sc] : sc, C = new T.Color(); q.applyMatrix4(new T.Matrix4().compose(V(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...s))); if (flat) q.computeVertexNormals();
      const a = q.attributes.position.array, b = q.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.n.push(b[i], b[i + 1], b[i + 2]); if (typeof col === 'number') { if (!i) C.setHex(col); } else C.setHex(col(a[i], a[i + 1], a[i + 2])); this.c.push(C.r, C.g, C.b); } return this;
    }
    /* col2 = colour of the corner c. Corner order and normal always agree, or the light comes from the wrong side */
    tri(a, b, c, col, col2 = col) { const n = V().crossVectors(V().subVectors(b, a), V().subVectors(c, a)).normalize(), L = [[a, col], [b, col], [c, col2]]; if (n.y < 0) { n.negate(); L.reverse(); } for (const [v, h] of L) { const C = new T.Color(); C.setHex(h); this.p.push(v.x, v.y, v.z); this.n.push(n.x, n.y, n.z); this.c.push(C.r, C.g, C.b); } return this; }
    limb(p, q, r1, r2, col, s = 7) { const d = V(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return this.add(new T.CylinderGeometry(r2, r1, l, s, 1), col, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [e.x, e.y, e.z]); }
    tube(P, r, col, n = 10, s = 6) { return this.add(K.tube(P, r, n, s), col); }
    ball(p, r, col, d = 1, flat = true, rot) { return this.add(new T.IcosahedronGeometry(1, d), col, p, rot || [p[0] * 9, p[1] * 7, p[2] * 8], r, flat); }
    /* Whole leaf along the points P; width(u); fold > 0 lets both halves hang down */
    leaf(P, width, col, rib = col, fold = .35) { const n = P.length - 1, L = [], R = [], Q = P.map(p => V(...p)); for (let i = 0; i <= n; i++) { const t = V().subVectors(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)]).normalize(), s = V().crossVectors(t, UP); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize(); const w = width(i / n), dn = V().crossVectors(s, t).multiplyScalar(-w * fold); L.push(Q[i].clone().addScaledVector(s, -w).add(dn)); R.push(Q[i].clone().addScaledVector(s, w).add(dn)); } for (let i = 0; i < n; i++) { this.tri(L[i], Q[i], Q[i + 1], col, rib).tri(L[i], Q[i + 1], L[i + 1], col).tri(R[i], Q[i], Q[i + 1], col, rib).tri(R[i], Q[i + 1], R[i + 1], col); } return this; }
    /* Feather leaf: many narrow leaflets on both sides of a rib */
    feather(P, n, len, wide, col, rib, droop = .35) { const cv = new T.CatmullRomCurve3(P.map(p => V(...p)), false, 'catmullrom', .5); this.add(new T.TubeGeometry(cv, 8, wide * .32, 4), rib); for (let i = 1; i <= n; i++) { const u = i / (n + .4), a = cv.getPoint(u), t = cv.getTangent(u), s = V().crossVectors(t, UP).normalize(), l = len(u); for (const k of [-1, 1]) { const tip = a.clone().addScaledVector(s, k * l * .86).addScaledVector(t, l * .5); tip.y -= l * droop; this.tri(a.clone().addScaledVector(t, -wide), a.clone().addScaledVector(t, wide), tip, i % 2 ? col : mix(col, 0x1c4a1c, .22)); } } return this; }
    done() { const g = new T.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3)); return g; }
  }
  const arc = (a, r, h0, h1, dn, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [r * u * Math.cos(a), h0 + h1 * Math.sin(Math.PI * Math.min(1, u * 1.15) * .75) - dn * u * u, r * u * Math.sin(a)]; });
  const star = (r, h, n, inner = .68) => { const p = []; for (let i = 0; i < 2 * n; i++) { const f = j => { const a = j * Math.PI / n, q = j % 2 ? r * inner : r; return [q * Math.cos(a), j % 2 ? h * .12 : -h * .16, q * Math.sin(a)]; }; p.push(0, h, 0, ...f(i + 1), ...f(i)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.computeVertexNormals(); return g; };
  const crown = (b, L, c, c2) => L.forEach((q, i) => b.ball(q.slice(0, 3), q[4] ? [q[3], q[4], q[3]] : q[3], mix(c, i % 2 ? c2 : 0x16401c, i % 2 ? .4 : .22)));
  const heart = (b, p, a, s, col) => { const c = Math.cos(a), q = Math.sin(a); b.leaf([[p[0], p[1], p[2]], [p[0] + c * s * .3, p[1] + s * .1, p[2] + q * s * .3], [p[0] + c * s * .65, p[1] - s * .3, p[2] + q * s * .65], [p[0] + c * s * .8, p[1] - s * .95, p[2] + q * s * .8]], u => s * [.2, .52, .42, .01][Math.round(u * 3)], col, 0x9ad06a, .1); };
  const X = {
    deodar(b) { b.limb([0, 0, 0], [0, .96, 0], .034, .006, 0x5e4632); for (let i = 0; i < 9; i++) { const u = i / 8; b.add(star(.33 * Math.pow(1 - u, .85) + .035, .17 - .04 * u, 11), (x, y, z) => mix(i % 2 ? 0x2c6650 : 0x3a7a60, 0x8fc0a0, Math.max(0, Math.hypot(x, z) / .36 - .35) * .55), [0, .15 + .72 * Math.pow(u, .95), 0], [0, i * .41, 0]); } },
    pine(b) { b.limb([0, 0, 0], [.02, .5, 0], .036, .028, 0x9a5c38).limb([.02, .5, 0], [0, .93, 0], .028, .01, 0xa8663e); const N = 15; for (let i = 0; i < N; i++) { const u = i / (N - 1), a = i * 2.4, r = .27 * (1 - .72 * u) * (i % 3 ? 1 : .6), y = .5 + .45 * u, p = [r * Math.cos(a), y, r * Math.sin(a)]; if (i < N - 2) b.limb([.01, y - .05, 0], p, .011, .006, 0x8a5232, 5); b.ball([p[0], p[1] + .012, p[2]], [.034, .024, .034], 0x4a8a34, 0); for (let k = 0; k < 24; k++) { const w = k * 2.4, e = -.25 + 1.35 * rnd(k, i + 2), d = V(Math.cos(w) * Math.cos(e), Math.sin(e), Math.sin(w) * Math.cos(e)), s = V(-Math.sin(w), 0, Math.cos(w)).multiplyScalar(.0115), o = V(...p), t = o.clone().addScaledVector(d, .12); b.tri(o.clone().sub(s), o.clone().add(s), t, 0x4f8c30, 0x98c858); } if (i % 5 === 1) b.ball([p[0], p[1] - .035, p[2]], [.022, .032, .022], 0x7a4626, 0); } },
    rhododendron(b) { b.limb([0, 0, 0], [.03, .3, 0], .04, .032, 0x6a4c3a).limb([.03, .28, 0], [.2, .55, .05], .026, .014, 0x6a4c3a).limb([.03, .28, 0], [-.18, .58, -.04], .026, .014, 0x6a4c3a); const L = [[0, .76, 0, .23], [.23, .62, .05, .19], [-.23, .64, -.03, .19], [.03, .6, .2, .18], [0, .62, -.2, .18], [.12, .82, .08, .16], [-.13, .84, .02, .16]]; crown(b, L, 0x2f6a34, 0x5a9a44); for (let i = 0; i < 22; i++) { const y = 1 - 1.15 * (i + .5) / 22, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), p = [.4 * r * Math.cos(a), .7 + .3 * y, .38 * r * Math.sin(a)]; b.ball(p, .052, i % 3 ? 0xd81c3c : 0xf0486a, 0); for (let k = 0; k < 3; k++) b.ball([p[0] + .036 * Math.cos(k * 2.1 + i), p[1] + .02, p[2] + .036 * Math.sin(k * 2.1 + i)], .03, 0xf0405c, 0); } },
    khejri(b) { const t = 0x5e4c3c; b.limb([0, 0, 0], [.05, .28, .01], .048, .036, t).limb([.05, .26, .01], [-.03, .5, 0], .036, .026, t).limb([.04, .3, 0], [.27, .66, .06], .026, .012, t).limb([-.03, .48, 0], [-.27, .7, -.04], .022, .011, t).limb([-.03, .48, 0], [.03, .78, -.05], .022, .01, t).limb([.03, .45, 0], [.1, .7, .2], .018, .009, t); crown(b, [[0, .86, 0, .24, .1], [.27, .76, .06, .21, .085], [-.28, .78, -.04, .21, .085], [.07, .76, .24, .2, .08], [-.05, .77, -.25, .2, .08], [.2, .87, -.12, .17, .075], [-.18, .88, .13, .17, .075]], 0x7f9c4c, 0xb4c878); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .14 + .2 * rnd(i, 3), x = r * Math.cos(a), z = r * Math.sin(a); b.tube([[x, .7, z], [x + .012, .64, z], [x, .56, z + .01]], .0065, 0xd8b858, 4, 4); } },
    cactus(b) { const pad = (x, y, z, w, h, r, c, turn = 0) => { b.add(new T.SphereGeometry(1, 16, 12), (X, Y) => mix(c, 0x9ccc6a, .5 * Math.max(0, Y - y + .1)), [x, y, z], [0, turn, r], [w, h, .055]); const c1 = Math.cos(r), s1 = Math.sin(r); for (let i = 0; i < 9; i++) { const u = [-.5, 0, .5][i % 3] * w * 1.1, v = [-.5, 0, .5][Math.floor(i / 3)] * h * 1.1, zz = .055 * Math.sqrt(Math.max(.05, 1 - (u / w) ** 2 - (v / h) ** 2)), px = u * c1 - v * s1, py = u * s1 + v * c1; for (const k of [-1, 1]) { const q = V(px * Math.cos(turn) + k * zz * Math.sin(turn), py, -px * Math.sin(turn) + k * zz * Math.cos(turn)).add(V(x, y, z)), n = V(k * Math.sin(turn), .25, k * Math.cos(turn)); b.add(new T.ConeGeometry(.009, .055, 4), 0xfaf4dc, [q.x + n.x * .02, q.y + .008, q.z + n.z * .02], [k * 1.2, turn, 0]); } } }; pad(0, .25, 0, .17, .26, .04, 0x4c9446); pad(-.2, .56, .01, .13, .19, .5, 0x58a24c, .3); pad(.2, .55, -.02, .135, .2, -.5, 0x54a04a, -.3); pad(.02, .64, .02, .13, .19, -.05, 0x5aa850); pad(-.31, .82, .03, .1, .14, .35, 0x68b45a, .4); pad(.32, .82, -.02, .1, .14, -.35, 0x68b45a, -.4); for (const [x, y, z] of [[.02, .84, .02], [.09, .81, .02], [-.05, .82, .02], [-.35, .97, .03], [.36, .97, -.02], [.27, .74, -.02]]) { b.ball([x, y, z], [.026, .036, .026], 0xc83a5c, 1, false); b.add(new T.ConeGeometry(.042, .04, 7).rotateX(Math.PI), 0xffd23a, [x, y + .045, z]); } },
    ker(b) { for (let i = 0; i < 30; i++) { const a = i * 2.4, r = .25 + .4 * rnd(i, 2), h = .45 + .5 * rnd(i, 3), c = Math.cos(a), s = Math.sin(a); b.tube([[.04 * c, 0, .04 * s], [r * .5 * c + .05 * s, h * .6, r * .5 * s], [r * c, h, r * s + .06 * c]], .0135, i % 2 ? 0x6f9a48 : 0x8ab45c, 5, 4); if (i % 2) b.tube([[r * .5 * c, h * .58, r * .5 * s], [r * .7 * c - .1 * s, h * .85, r * .7 * s + .1 * c]], .009, 0x7faa50, 3, 4); if (i % 2 === 0) b.ball([r * c, h, r * s + .06 * c], .035, 0xe8502e, 0); } },
    jackfruit(b) { const t = 0x6e523c; b.limb([0, 0, 0], [0, .52, 0], .068, .05, t, 9).limb([0, .42, 0], [.2, .66, .04], .034, .02, t).limb([0, .45, 0], [-.2, .68, -.03], .034, .02, t); crown(b, [[0, .84, 0, .25], [.24, .72, .04, .21], [-.24, .73, -.02, .21], [.02, .7, .22, .19], [0, .7, -.22, .2], [.13, .9, .1, .17], [-.14, .92, .04, .17]], 0x2a7430, 0x5aa040); for (const [x, y, z, s] of [[.085, .36, .05, 1], [-.09, .27, .05, .95], [.02, .16, .09, .8], [.17, .52, .1, .75], [-.17, .53, .09, .7]]) { b.add(new T.IcosahedronGeometry(1, 1), 0xb8bc34, [x, y, z], [x * 9, 0, 0], [.066 * s, .1 * s, .066 * s], true); b.limb([x * .5, y + .13 * s, z * .4], [x, y + .09 * s, z], .008, .008, 0x5a6a2a, 5); } },
    banana(b) { b.limb([0, 0, 0], [0, .46, 0], .07, .045, 0xa9b75c, 9); for (const r of [.4, 2.4, 4.6]) b.limb([.05 * Math.cos(r), 0, .05 * Math.sin(r)], [.02 * Math.cos(r), .4, .02 * Math.sin(r)], .03, .02, 0xc0b870, 5); for (let i = 0; i < 8; i++) { const a = i * 2.4 + .3, u = i / 7, r = .46 - .22 * u; b.leaf(arc(a, r, .44, .36 + .22 * u, .3 - .16 * u, 9), q => .008 + .066 * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, .04 + q * .955))), .55), i % 2 ? 0x55b03a : 0x6cc048, 0xd0e48a, .3); } b.tube([[.03, .5, .03], [.12, .55, .12], [.16, .42, .16], [.16, .26, .16]], .012, 0x8aa040, 8, 5); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const a = i * 1.05, y = .43 - k * .055; b.tube([[.16 + .016 * Math.cos(a), y, .16 + .016 * Math.sin(a)], [.16 + .05 * Math.cos(a), y + .005, .16 + .05 * Math.sin(a)], [.16 + .055 * Math.cos(a), y + .045, .16 + .055 * Math.sin(a)]], .0125, 0xf0d030, 3, 5); } b.ball([.16, .23, .16], [.03, .055, .03], 0x8a2a58, 1, false); },
    pepper(b) { b.limb([0, 0, 0], [0, 1.02, 0], .062, .05, 0x7a5c44, 9); crown(b, [[0, 1.02, 0, .2], [.18, .95, .04, .15], [-.18, .96, 0, .15]], 0x3a7a34, 0x7ab04a); b.tube(Array.from({ length: 13 }, (_, i) => [.068 * Math.cos(i * .9), i * .072, .068 * Math.sin(i * .9)]), .011, 0x8a9a4a, 40, 5); for (let i = 0; i < 40; i++) { const a = i * 2.4, y = .06 + .82 * i / 40; heart(b, [.07 * Math.cos(a), y, .07 * Math.sin(a)], a, .105 + .02 * rnd(i, 1), i % 2 ? 0x2f8c3c : 0x44a44a); } for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1, y = .2 + .6 * i / 9, x = .13 * Math.cos(a), z = .13 * Math.sin(a); for (let k = 0; k < 6; k++) b.ball([x, y - k * .02, z], .0135, k % 3 === 1 ? 0xd83020 : 0x7ab040, 0); } },
    bamboo(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .12 * Math.sqrt(i / 9), h = .78 + .25 * rnd(i, 3), x = r * Math.cos(a), z = r * Math.sin(a), lean = .16 + .1 * rnd(i, 5), at = u => [x + lean * u * u * Math.cos(a), h * u, z + lean * u * u * Math.sin(a)]; for (let k = 0; k < 8; k++) { b.limb(at(k / 8), at((k + 1) / 8), .0165 - .001 * k, .0155 - .001 * k, i % 2 ? 0xa2bc42 : 0x86ac3a, 6); const q = at((k + 1) / 8); b.add(new T.CylinderGeometry(.02 - .001 * k, .02 - .001 * k, .01, 6), 0xe0dca0, q); if (k > 2) for (let j = 0; j < 4; j++) { const w = a + j * 1.7 + k, p = V(...q), t = V(q[0] + .13 * Math.cos(w), q[1] - .05 + .05 * (j % 2), q[2] + .13 * Math.sin(w)), s = V(-Math.sin(w), .3, Math.cos(w)).multiplyScalar(.014), m = p.clone().lerp(t, .4); b.tri(m.clone().add(s), m.clone().sub(s), t, 0x5aa03a, 0x7cc050).tri(m.clone().add(s), m.clone().sub(s), p, 0x4a9034); } } } },
    fern(b) { for (let i = 0; i < 11; i++) { const a = i * 2.4, u = i / 11, r = .62 - .28 * u; b.feather(arc(a, r, 0, .62 + .3 * u, .42 - .2 * u, 5), 13, q => .19 * Math.pow(1 - q, .7) * (q < .15 ? .6 : 1) + .012, .021, i % 2 ? 0x4fae3a : 0x68c048, 0x6a8a3a, .1); } },
    grass(b) { for (let i = 0; i < 34; i++) { const a = i * 2.4, r = .2 * Math.sqrt(i / 34), h = .55 + .45 * rnd(i, 2), t = .16 + .3 * rnd(i, 4), x = r * Math.cos(a), z = r * Math.sin(a), at = u => [x + t * u * u * Math.cos(a), h * (u - .12 * u * u), z + t * u * u * Math.sin(a)]; b.leaf([0, .4, .75, 1].map(at), u => .02 * (1 - u) + .002, i % 3 ? 0x7cbc46 : 0x5a9c38, 0x9cd060, .2); if (i % 7 === 0) { const p = at(1); b.limb(p, [p[0], p[1] + .14, p[2]], .016, .006, 0xd8c080, 5); } } },
    coconut(b) { const at = u => [.2 * u * u, .82 * u, 0]; for (let k = 0; k < 11; k++) b.limb(at(k / 11), at((k + 1) / 11), .036 - .0013 * k, .031 - .0013 * k, k % 2 ? 0xa48e74 : 0x86705a, 8); const [x, y] = at(1); for (let i = 0; i < 13; i++) { const a = i * 2.4, u = (i % 5) / 4, P = arc(a, .4 - .05 * u, 0, .1 + .2 * u, .28 - .22 * u, 6).map(p => [p[0] + x, p[1] + y, p[2]]); b.feather(P, 15, q => .135 * Math.pow(Math.sin(Math.PI * Math.min(1, .16 + q * .8)), .7), .023, i % 2 ? 0x3c9430 : 0x54a838, 0x9aa848, .5); } for (let i = 0; i < 6; i++) b.ball([x + .055 * Math.cos(i * 1.05), y - .035 - .02 * (i % 2), .055 * Math.sin(i * 1.05)], [.034, .04, .034], i % 2 ? 0xd88a2c : 0x6aa83a, 1, false); },
    mangrove(b) { const t = 0x7c5c48; b.limb([0, .36, 0], [.02, .66, 0], .042, .03, t); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .2 + .2 * rnd(i, 3), h = .32 + .16 * rnd(i, 4), c = Math.cos(a), s = Math.sin(a); b.tube([[.02 * c, h, .02 * s], [r * .55 * c, h * .85, r * .55 * s], [r * .92 * c, h * .4, r * .92 * s], [r * c, -.02, r * s]], .0155, i % 2 ? t : 0x94705a, 8, 5); } for (let i = 0; i < 26; i++) { const a = i * 2.4 + .5, r = .3 + .24 * Math.sqrt(rnd(i, 6)), h = .1 + .07 * rnd(i, 7); b.add(new T.ConeGeometry(.0135, h, 5), 0xa88a70, [r * Math.cos(a), h / 2 - .005, r * Math.sin(a)]); } b.limb([.02, .6, 0], [.22, .74, .03], .02, .012, t).limb([.02, .6, 0], [-.22, .74, -.02], .02, .012, t); crown(b, [[0, .88, 0, .22, .15], [.24, .8, .05, .2, .13], [-.25, .81, -.03, .2, .13], [.03, .78, .23, .19, .12], [0, .79, -.23, .19, .12], [.14, .92, -.09, .15, .1], [-.14, .93, .1, .15, .1]], 0x3f963e, 0x86c050); },
    creeper(b) { for (let i = 0; i < 6; i++) { const a = i * 1.05 + .2, L = .5 + .16 * rnd(i, 2), P = Array.from({ length: 6 }, (_, k) => { const u = k / 5; return [L * u * Math.cos(a) + .07 * Math.sin(k * 1.7) * Math.sin(a), .02, L * u * Math.sin(a) - .07 * Math.sin(k * 1.7) * Math.cos(a)]; }); b.tube(P, .0125, 0x9a6a4a, 12, 5); for (let k = 1; k < 6; k++) for (const s of [-1, 1]) { const w = a + s * 1.2, p = P[k]; for (const e of [-.42, .42]) b.leaf([[p[0], .03, p[2]], [p[0] + .07 * Math.cos(w + e), .1, p[2] + .07 * Math.sin(w + e)], [p[0] + .13 * Math.cos(w + e * .8), .08, p[2] + .13 * Math.sin(w + e * .8)]], u => .045 * Math.sin(Math.PI * Math.min(1, .25 + u * .7)), k % 2 ? 0x4fae44 : 0x6cc052, 0xb0dc80, .2); } const q = P[2 + i % 3], y = .19; b.limb([q[0], .02, q[2]], [q[0], y - .06, q[2]], .008, .008, 0x7a9a4a, 5); b.add(new T.ConeGeometry(.085, .1, 10, 1, true).rotateX(Math.PI), 0xc84ab8, [q[0], y, q[2]], [.35, 0, .2]); b.ball([q[0], y + .005, q[2]], .024, 0x8a2080, 0); } },
    lotus(b) { const pad = (x, z, r, y, a) => { b.add(K.lathe([[0, 0], [r * .5, r * .05], [r * .85, r * .13], [r, r * .28]], 20), (X, Y, Z) => { const w = Math.atan2(Z - z, X - x) * 11; return Math.cos(w) > .86 ? 0x9ad890 : Math.hypot(X - x, Z - z) > r * .86 ? 0x66b868 : 0x3c9a58; }, [x, y, z], [0, a, 0]); b.limb([x, -.03, z], [x, y, z], .014, .012, 0x6a9a4a, 5); }; pad(-.3, .1, .21, .015, 0); pad(.3, .16, .22, .02, 1); pad(.1, -.28, .22, .1, 2); pad(-.24, -.26, .17, .16, 3); pad(.36, -.16, .15, .012, 4);
      const bloom = (x, y, z, s) => { b.limb([x * .7, -.03, z * .7], [x, y, z], .013, .011, 0x6a9a4a, 5); for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const a = i * .785 + k * .4, o = [1.2, .8, .42][k], P = [0, .35, .7, 1].map(u => [x + s * .2 * Math.sin(u * o) * 1.15 * Math.cos(a), y + s * .22 * u * Math.cos(o * .62) * (1 - .1 * u), z + s * .2 * Math.sin(u * o) * 1.15 * Math.sin(a)]); b.leaf(P, u => s * .056 * Math.sin(Math.PI * Math.min(1, .18 + u * .8)), [0xf078a8, 0xf890b8, 0xfcb0cc][k], 0xffdcea, -.35); } b.add(new T.CylinderGeometry(.04 * s, .022 * s, .05 * s, 10), 0xf0d040, [x, y + .055 * s, z]); }; bloom(.03, .34, .06, 1.35); b.limb([-.1, -.03, .2], [-.13, .24, .22], .011, .01, 0x6a9a4a, 5); b.ball([-.13, .28, .22], [.035, .065, .035], 0xf080ac, 1, false); },
    lily(b) { const pad = (x, z, r, a) => { b.add(new T.CylinderGeometry(r, r * .96, .014, 22, 1, false, .22, 5.84), (X, Y, Z) => Math.hypot(X - x, Z - z) > r * .93 ? 0xa85a4a : 0x4aa04c, [x, .008, z], [0, a, 0]); }; pad(-.28, .12, .2, 0); pad(.28, .2, .19, 1.4); pad(.06, -.26, .21, 3); pad(-.3, -.25, .14, 4); pad(.4, -.14, .15, 5); for (const [x, z, s] of [[.02, .06, 1.25], [-.08, .34, .8]]) { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { const a = i * .7 + k * .35, l = s * (k ? .13 : .19); b.leaf([[x, .03, z], [x + l * .55 * Math.cos(a), .045 + .05 * k + .02, z + l * .55 * Math.sin(a)], [x + l * Math.cos(a), .06 + .1 * k + .03, z + l * Math.sin(a)]], u => s * .034 * Math.sin(Math.PI * Math.min(1, .2 + .78 * u)), k ? 0xffffff : 0xe8dcff, 0xffffff, -.2); } b.ball([x, .09, z], [.036 * s, .045 * s, .036 * s], 0xffc828, 1, false); } },
    bush(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .34 * Math.sqrt(i / 9), y = .42 + .3 * rnd(i, 2) - r * .4; b.limb([0, 0, 0], [r * Math.cos(a), y, r * Math.sin(a)], .016, .01, 0x6a5444, 4); b.ball([r * Math.cos(a), y, r * Math.sin(a)], [.19, .16, .19], i % 2 ? 0x8ea884 : 0x748f6a); } for (let i = 0; i < 30; i++) { const a = i * 2.4, y = 1 - 1.1 * (i + .5) / 30, r = Math.sqrt(Math.max(0, 1 - y * y)); b.ball([.45 * r * Math.cos(a), .46 + .34 * y, .45 * r * Math.sin(a)], .031, 0xf08a1c, 0); } },
    tree(b) { const t = 0x7a6250; b.limb([0, 0, 0], [0, .55, 0], .05, .034, t).limb([0, .42, 0], [.18, .66, .03], .024, .014, t).limb([0, .45, 0], [-.18, .68, -.03], .024, .014, t); crown(b, [[0, .84, 0, .23], [.21, .73, .04, .19], [-.21, .74, -.02, .19], [.02, .7, .2, .17], [0, .72, -.2, .18]], 0x5a9c38, 0xa8cc50); },
    giant(b) { const t = 0x86705c; b.limb([0, .1, 0], [0, .78, 0], .038, .026, t, 8); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.tri(V(0, .26, 0), V(.12 * Math.cos(a), 0, .12 * Math.sin(a)), V(0, 0, 0), t); } crown(b, [[0, .92, 0, .21, .12], [.2, .82, .03, .18, .11], [-.2, .84, -.03, .18, .11], [.02, .8, .2, .16, .1], [0, .82, -.2, .17, .1]], 0x2f7a32, 0x68a83c); for (const [a, h] of [[.5, .72], [2.6, .66], [4.6, .74]]) { b.tube([[.045 * Math.cos(a), 0, .045 * Math.sin(a)], [.05 * Math.cos(a + .8), h * .5, .05 * Math.sin(a + .8)], [.1 * Math.cos(a + 1), h, .1 * Math.sin(a + 1)]], .008, 0x4a7a30, 8, 4); for (let k = 1; k < 7; k++) b.ball([.055 * Math.cos(a + k * .14), h * k / 7, .055 * Math.sin(a + k * .14)], .03, 0x58a83c, 0); } }
  };
  F.names = Object.keys(X); F.geo = n => K.once('flora' + n, () => { const b = new Pen(); X[n](b); return b.done(); });
  /* One plant that can wilt. how: dry = brown and thin, cold = pale with snow on it, wet = dark yellow and bent */
  const HOW = { dry: [0xb08648, .3, .5], cold: [0x8d8478, .34, .4], wet: [0x7c6a30, .42, .8] };
  F.plant = (root, name, size = .25) => {
    const src = F.geo(name), g = src.clone(), m = K.mesh(g, F.mat()), P = src.attributes.position.array, N = src.attributes.normal.array, C = src.attributes.color.array, p = g.attributes.position, c = g.attributes.color; let key = '0'; m.scale.setScalar(size); m.frustumCulled = false; root.add(m); m.kind = name;
    m.wilt = (w, how = 'dry') => { w = Math.round(w * 40) / 40; const k = w ? w + how : '0'; if (k === key) return; key = k; const [hex, sink, lean] = HOW[how], t = new T.Color(); t.setHex(hex); for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], lum = .55 + 1.4 * (C[i] + C[i + 1] + C[i + 2]) / 3, r = Math.hypot(x, z), u = Math.max(0, y); p.array[i] = x * (1 - .15 * w) + .42 * lean * w * u * u; p.array[i + 1] = y - w * (sink * u + .25 * r * Math.min(1, u * 3)); p.array[i + 2] = z * (1 - .15 * w); const s = how === 'cold' && N[i + 1] > .3 ? w * .95 : 0; [t.r, t.g, t.b].forEach((v, j) => { const q = C[i + j] + (v * lum - C[i + j]) * w * .92; c.array[i + j] = q + ((.86 + .05 * j) - q) * s; }); } p.needsUpdate = c.needsUpdate = true; }; return m;
  };
  F.many = (root, name, n) => { const I = new T.InstancedMesh(F.geo(name), F.mat(), n), o = new T.Object3D(); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.count = 0; root.add(I); let key = ''; I.put = L => { const k = L.map(q => q.map(v => +v.toFixed(3)).join()).join(';'); if (k === key) return; key = k; I.count = Math.min(n, L.length); I.visible = I.count > 0; for (let i = 0; i < I.count; i++) { const [x, y, z, s, a = 0] = L[i]; o.position.set(x, y, z); o.scale.setScalar(Math.max(.0001, s)); o.rotation.y = a; o.updateMatrix(); I.setMatrixAt(i, o.matrix); } I.instanceMatrix.needsUpdate = true; }; return I; };
  /* Points in one draw call: rain, snow */
  F.dots = (root, geo, mat, n) => { const I = new T.InstancedMesh(geo, mat, n), o = new T.Object3D(); I.frustumCulled = false; I.count = 0; root.add(I); I.put = L => { I.count = Math.min(n, L.length); I.visible = I.count > 0; for (let i = 0; i < I.count; i++) { o.position.set(L[i][0], L[i][1], L[i][2]); o.scale.setScalar(L[i][3] === undefined ? 1 : L[i][3]); o.updateMatrix(); I.setMatrixAt(i, o.matrix); } I.instanceMatrix.needsUpdate = true; }; return I; };
  F.rain = (root, n = 120) => F.dots(root, new T.BoxGeometry(.003, .036, .003), new T.MeshBasicMaterial({ color: 0x4a9ae0, transparent: true, opacity: .85 }), n);
  F.snow = (root, n = 70) => F.dots(root, new T.IcosahedronGeometry(.0065, 0), new T.MeshBasicMaterial({ color: 0xffffff }), n);

  /* ---------- sky and light ---------- */
  const SKY = { mild: ['#3a8edc', '#d2e8f4', .8], cold: ['#2a74c8', '#c4dcf0', .7], hot: ['#4a98dc', '#f2e4c4', .15], wet: ['#6f9cb4', '#dce8e6', 1.3], sea: ['#2f8ee0', '#cdeaf4', .7] };
  F.sky = kind => K.once('floraSky' + kind, () => { const [a, c, n] = SKY[kind]; return K.canvasTex(1024, 512, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a); q.addColorStop(.5, c); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 24; i++) { const x = rnd(i, 1) * w, y = h * (.3 + .15 * rnd(i, 2)), s = 14 + 26 * rnd(i, 3); for (let k = 0; k < 12; k++) { const px = x + (rnd(i * 31 + k, 4) - .5) * s * 5, py = y + (rnd(i * 31 + k, 5) - .5) * s * .7, r = s * (.35 + .6 * rnd(i * 31 + k, 6)), t = g.createRadialGradient(px, py, 0, px, py, r); t.addColorStop(0, `rgba(255,255,255,${.2 * n})`); t.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = t; g.fillRect(px - r, py - r, 2 * r, 2 * r); } } }); });
  const FOG = { mild: 0xc4def0, cold: 0xb8d4ec, hot: 0xecdcb8, wet: 0xc8dcd8, sea: 0xc0e2f0 };
  const open = (span, kind) => { const S = LAB.engine.stage(span), root = S.root, g = new T.Group(); root.add(g); const d = new T.Mesh(new T.SphereGeometry(60, 32, 20), new T.MeshBasicMaterial({ map: F.sky(kind), side: T.BackSide, fog: false, depthWrite: false })); d.renderOrder = -10; root.add(d); const B = { scene: S.scene, root, s0: { root }, g, b: new K.Batch(), S }; S.scene.fog = new T.Fog(FOG[kind], 9, 50); S.scene.background = new T.Color(); S.scene.traverse(e => { if (e.isHemisphereLight) { e.color.setHex(0xd6eaff); e.groundColor.setHex(0x7a7a58); e.intensity = .62; } if (e.isDirectionalLight) { if (e.castShadow) { e.color.setHex(0xfff0d4); e.intensity = 1.35; } else e.intensity = .18; } }); B.air = k => { d.material.map = F.sky(k); S.scene.fog.color.setHex(FOG[k]); S.scene.background.setHex(FOG[k]); }; B.air(kind); return B; };
  const { fbm, ridge } = LAB.noise, st = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, near = (x, z, q, r) => 1 - st(Math.hypot(x - q[0], z - q[1]), r * .55, r);
  const water = (w, d, c = 0x2f8ab8, op = .84) => new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-HP), new T.MeshPhysicalMaterial({ color: c, roughness: .14, metalness: .1, transparent: true, opacity: op, envMapIntensity: 1.1 }));
  F.water = water;
  /* Far trees without shadows */
  F.wood = (root, kind, L) => { LAB.wood(root, kind, L); root.children.slice(-2).forEach(e => { e.castShadow = false; }); };

  /* ---------- six regions in one model of a country ---------- */
  /* key, name, [x, z] of the planting place */
  F.SITE = { M: ['mountain', [-.5, -.36]], D: ['desert', [0, -.36]], R: ['rainforest', [.5, -.36]], P: ['pond', [-.5, .06]], S: ['muddy shore', [0, .06]], B: ['sandy beach', [.5, .06]] };
  F.high = (x, z) => {
    const s = F.SITE, m = st(-x, .2, .34) * st(-z, .2, .75), PK = Math.max(...[[-.8, -.74, .34], [-.5, -.72, .4], [-.27, -.8, .27], [-1.12, -.8, .33], [-1.45, -.76, .27]].map(([a, c, t]) => t - Math.hypot(x - a, (z - c) * .95) * (.95 + .75 * ridge(x * 5 + 3, z * 5 + 1)))), pk = Math.max(0, PK) + st(-x, .2, .36) * st(-z, .16, .36) * .05, du = (1 - st(Math.abs(x), .18, .3)) * st(-z, .1, .3) * (.03 + .022 * Math.sin(x * 9 + z * 22 + 2 * Math.sin(x * 5))), fo = st(x, .2, .34) * st(-z, .14, .8) * .16;
    let y = .006 + pk + du + fo + .012 * (fbm(x * 6, z * 6) - .5); y += (.1 - y) * near(x, z, s.M[1], .16); y += (.03 - y) * near(x, z, s.D[1], .13); y += (.05 - y) * near(x, z, s.R[1], .13);
    const land = -x > .24 ? 1 : 1 - st(z, .1 + .02 * Math.sin(x * 11), .22), pond = near(x, z, s.P[1], .2); y = y * land - .07 * (1 - land); y += (-.05 - y) * pond; if (z > .02 && land > .5) y *= .5; return y + (.004 - y) * near(x, z, s.S[1], .14) * .8 + (.01 - y) * near(x, z, s.B[1], .13) * .5;
  };
  const country = span => {
    const B = open(span, 'mild'), { root } = B; B.cam = { dir: [0, .72, 1] };
    const tint = (x, z, y, s) => { const n = fbm(x * 7, z * 7), m = st(-x, .18, .3) * st(-z, .16, .28), d = (1 - st(Math.abs(x + .02 * n), .2, .27)) * st(-z, .12, .2), r = st(x, .2, .28) * st(-z, .1, .2); if (y > .15 + .07 * n && x < -.1 && z < -.4) return 0xd6dee8; if (m > .5) return y > .105 || s > .9 ? n > .5 ? 0x7c8288 : 0x8c8f8c : n > .5 ? 0x6a9a50 : 0x7a9a5c; if (d > .5) return n > .5 ? 0xe8bc68 : 0xdcae58; if (r > .5) return n > .5 ? 0x2f7a30 : 0x3f8a38; if (Math.hypot(x - F.SITE.S[1][0], z - F.SITE.S[1][1]) < .2 + .04 * n && z > -.14) return n > .5 ? 0x7a5a42 : 0x6a4c38; if (x > .2 && z > -.1 - .03 * n) return n > .5 ? 0xf2d9a0 : 0xe8cc90; if (y < -.012) return x < -.24 ? 0x6a5a3c : 0xc8ac78; return n > .5 ? 0x7cb84a : 0x68a63e; };
    root.add(LAB.land(-1.7, 1.7, -1.6, 1.25, 130, 108, F.high, tint)); root.add(LAB.land(-14, 14, -16, -1.55, 60, 30, (x, z) => x < -.2 ? 1.4 * st(-x, .2, 1.6) * st(-z, 1.5, 3) * ridge(x * .5, z * .5) : .1 * st(x, .2, 2) * fbm(x, z), (x, z, y) => x < -.2 ? y > .5 ? 0xd2dae4 : 0x7f8a78 : x < .3 ? 0xe0b260 : 0x2f7a30));
    B.sea = water(3.4, 1.9, 0x2a8cc0, .82); B.sea.position.set(1.46, -.012, 1.05); root.add(B.sea); const p = water(.36, .36, 0x3a94b4, .8); p.geometry.dispose(); p.geometry = new T.CircleGeometry(.158, 40).rotateX(-HP); p.position.set(F.SITE.P[1][0], -.006, F.SITE.P[1][1]); root.add(p);
    /* small plants of the regions far behind, so that each place looks like itself */
    const L = [], C = [], N = [], H = F.high; for (let i = 0; i < 92; i++) { const x = .27 + 1.35 * rnd(i, 1), z = -.56 - .8 * rnd(i, 2); L.push([x, H(x, z) - .01, z, .13 + .08 * rnd(i, 3), i]); } for (let i = 0; i < 34; i++) { const x = .72 + .85 * rnd(i, 8), z = -.1 - .4 * rnd(i, 9); L.push([x, H(x, z) - .01, z, .12 + .06 * rnd(i, 3), i]); } F.wood(root, 'leaf', L); for (let i = 0; i < 90; i++) { const x = -.3 - 1.25 * rnd(i, 4), z = -.24 - .55 * rnd(i, 5), y = H(x, z); if (y > .13 || Math.hypot(x + .5, z + .36) < .17 || z > -.3 && Math.abs(x + .5) < .16) continue; N.push([x, y - .008, z, .07 + .05 * rnd(i, 6), i]); } F.wood(root, 'pine', N);
    const gr = F.many(root, 'grass', 26); gr.castShadow = false; for (let i = 0; i < 26; i++) { const x = -1.3 + 1.05 * rnd(i, 7), z = -.12 + .75 * rnd(i, 8); if (Math.hypot(x + .5, z - .06) < .19 || H(x, z) < 0) continue; C.push([x, H(x, z) - .004, z, .035 + .02 * rnd(i, 9), i]); } gr.put(C); return B;
  };
  /* ---------- open plain with far hills ---------- */
  const plain = span => { const B = open(span, 'mild'), { root } = B; root.add(LAB.land(-22, 22, -30, 4, 110, 80, (x, z) => (z < -5 ? (-z - 5) * .13 * fbm(x * .14, z * .14) * 2 : 0) + .03 * (fbm(x * 1.2, z * 1.2) - .5) - .012, (x, z) => { const n = fbm(x * 1.6, z * 1.6); return z < -9 ? n > .5 ? 0x7fa468 : 0x6c965c : n > .52 ? 0xb8b468 : n > .42 ? 0xa4ac5c : 0x92a252; })); const W = []; for (let i = 0; i < 44; i++) { const x = (rnd(i, 1) - .5) * 26, z = -7 - 7 * rnd(i, 2); W.push([x, (z < -5 ? (-z - 5) * .13 * fbm(x * .14, z * .14) * 2 : 0) - .05, z, .5 + .4 * rnd(i, 3), i]); } F.wood(root, 'leaf', W); return B; };
  /* ---------- a path through four regions: B.go(kind) shows one, B.shift(x) moves it past the viewer ---------- */
  F.AIR = { M: 'cold', D: 'hot', R: 'wet', B: 'sea' };
  F.pathZ = x => .12 + .035 * Math.sin(x * 2.2);
  const GROUND = { M: [0x6f9a4c, 0x5a8640, 0x8f8a7c], D: [0xe6ba68, 0xd8aa56, 0xf0d090], R: [0x4a7a34, 0x3a6a2c, 0x8a5e3c], B: [0xe8d09a, 0xdcc288, 0xf6e6bc] };
  const walk = span => {
    const B = open(span, 'cold'), { root } = B, G = {}; B.W = {};
    for (const k of ['M', 'D', 'R', 'B']) { const g = G[k] = new T.Group(), far = new T.Group(), C = GROUND[k], h = (x, z) => (z < -.95 ? { M: .22, D: .1, R: .1, B: -.09 }[k] * st(-z, .95, 3) * (.5 + fbm(x * .7, z * .7)) : 0) + (z < -.25 && k !== 'B' ? .05 * (fbm(x * 1.8, z * 1.8) - .4) * st(-z, .25, .6) : 0) + (k === 'D' && z < -.9 ? .12 * Math.sin(x * 1.3 + z * 2) * st(-z, .9, 2) : 0) - .002;
      B.W[k] = { g, h }; g.add(LAB.land(-4, 7, -7, 1.6, 126, 74, h, (x, z) => { const n = fbm(x * 3, z * 3), e = Math.abs(z - F.pathZ(x)); return e < .1 + .02 * n ? C[2] : k === 'B' && z < -.58 - .06 * n ? 0x8a6c50 : n > .5 ? C[0] : C[1]; })); g.add(far); root.add(g); B.W[k].far = far;
      const T1 = []; if (k === 'M') { far.add(LAB.land(-16, 22, -20, -6, 90, 30, (x, z) => 3 * st(-z, 6, 11) * (1 - .8 * st(-z, 15, 20)) * Math.pow(ridge(x * .16 + 2, z * .16), 1.2) - .2, (x, z, y, s) => y > .75 + .4 * fbm(x, z) ? 0xe2e8f0 : y > .45 ? 0x6c7684 : 0x4a7a50, { flatShading: true })); for (let i = 0; i < 80; i++) T1.push([-3.6 + 10 * rnd(i, 1), 0, -1.7 - 3.6 * rnd(i, 2), .32 + .3 * rnd(i, 3), i]); T1.forEach(q => { q[1] = h(q[0], q[2]) - .03; }); F.wood(g, 'pine', T1); }
      if (k === 'R') { for (let i = 0; i < 104; i++) { const x = -3.8 + 10.6 * ((i * .618) % 1), z = -1.35 - 2.4 * rnd(i, 2); T1.push([x, h(x, z) - .04, z, .55 + .3 * -z * rnd(i, 3), i]); } F.wood(g, 'leaf', T1); }
      if (k === 'B') { const w = water(60, 24, 0x1f90c4, .9); w.position.set(1, -.03, -13.1); g.add(w); for (let i = 0; i < 3; i++) { const f = new T.Mesh(new T.PlaneGeometry(12, .035).rotateX(-HP), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); f.position.set(1, -.024, -1.32 - i * .22 - .1 * i * i); g.add(f); } const b = new K.Batch(); b.add(K.extrude([[-.5, .16], [-.36, 0], [.36, 0], [.55, .2], [.3, .1], [-.3, .09]], .16, .01), M.satin(0xb0452a), [.9, -.04, -4]).add(K.cyl(.01, .012, .7, 8), M.satin(0x6a4a30), [.9, .36, -4]).add(K.extrude([[0, 0], [.4, .05], [0, .55]], .01, .002), M.satin(0xf8f0dc), [.92, .1, -4]); b.build(g); }
      if (k === 'D') { const d = LAB.land(-14, 20, -18, -6.5, 80, 24, (x, z) => 1.3 * st(-z, 6.5, 10) * fbm(x * .35, z * .3) - .1, (x, z) => fbm(x, z) > .5 ? 0xe8bc70 : 0xdcae60); far.add(d); }
      const st1 = [], c = { M: 0x9a9c9c, D: 0xc89a68, R: 0x6c7468, B: 0xb8a890 }[k]; for (let i = 0; i < 26; i++) { const x = -1.8 + 6 * rnd(i, 11), s = i % 2 ? 1 : -1, z = F.pathZ(x) + s * (.13 + .05 * rnd(i, 12)); st1.push([x, h(x, z), z, .5 + rnd(i, 13), i]); } const I = new T.InstancedMesh(new T.DodecahedronGeometry(.022, 0), std(c, { flatShading: true }), st1.length), o = new T.Object3D(); st1.forEach(([x, y, z, s, a], i) => { o.position.set(x, y, z); o.scale.set(s, s * .7, s); o.rotation.y = a; o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; g.add(I); }
    let now = ''; B.go = k => { if (k === now) return; now = k; for (const j in G) G[j].visible = j === k; B.air(F.AIR[k]); }; B.shift = x => { for (const j in G) { G[j].position.x = -x; B.W[j].far.position.x = x * .82; } }; B.go('M'); return B;
  };
  const PL = { floraland: country, floraplain: plain, florawalk: walk }, old = LAB.where; LAB.where = (name, span, ...a) => PL[name] ? (LAB.bright = true, PL[name](span)) : old(name, span, ...a);
})();

/* ===== models/animals, their needs and three places with water ===== */
/* Lab 30206. Load after 'stuff', 'point', 'flora', before 'touch'. Labs 30207 and 30208 may reuse it (only additions, please).
   LAB.fn.animal(root, name, size) → group. All animals look to +x, are about 1 long and stand on y = 0 (fish and dolphin: middle of the body y = 0). One draw call for each part, 2000 to 6000 triangles.
     names: duck (g.legs, g.wing[2]) · turtle (g.leg[4], g.head) · peacock (g.train, g.fan) · squirrel (Indian palm squirrel, g.tail) · sparrow (g.wing[2]) · dolphin (Ganga river dolphin, g.tail) · rohu (fish, g.tail) · frog (g.leg[2]) · deer (chital, g.head, bend it with g.head.rotation.z)
     duck and sparrow: g.fly(0..1, t) spreads and beats the wings · peacock: g.open(0..1) opens the fan
   LAB.fn.thing(root, name, size) → still thing on y = 0. names: can (watering can, spout to −x) pot (clay pot on its side, opening to +z) nestbox (on a post) seeds (dish of grain) stone weed (water plant) tuft (grass) bucket log reed shoal (small fishes round the origin)
   LAB.fn.bugs(root, n).put([[x, y, z, size]], t) small flying insects · LAB.fn.icon(c, name, x, y, r, colour) draws food | water | air | shelter on a canvas
   LAB.fn.needs(root, [x, y, z], w) board with the four needs: put([food, water, air, shelter], air bar 0..1 or null); each value '?' (not known), 0..1 (part of the way), 'ok' or 'no'
   LAB.fn.front(h, x0, x1, z, bottom) cut face of the ground · LAB.fn.pane(h, level, x0, x1, z, material) upright sheet of water between ground and level
   Places: 'faunagarden' (garden with a hollow cut open in front: B.G), 'faunapond' (pond with banks: B.D), 'faunariver' (river and bank cut open like an aquarium: B.V). The heads of the three functions tell what B holds. */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, rnd = LAB.rnd, F = LAB.fl, N = LAB.fn = {}, V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0), mix = LAB.mix, O3 = [0, 0, 0];
  const st = N.st = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); }, { fbm } = LAB.noise, two = f => { f(1); f(-1); };
  const skin = N.skin = () => K.once('faunaMat', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, envMapIntensity: .45, side: T.DoubleSide }));
  /* Collects coloured parts into one geometry. col = colour or f(x, y, z) → colour, asked at the place in the model */
  class Pen {
    constructor() { this.p = []; this.n = []; this.c = []; }
    add(g, col, pos = O3, rot = O3, sc = 1) {
      const q = g.index ? g.toNonIndexed() : g.clone(), s = typeof sc === 'number' ? [sc, sc, sc] : sc, C = new T.Color(); q.applyMatrix4(new T.Matrix4().compose(V(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...s)));
      const a = q.attributes.position.array, b = q.attributes.normal.array; for (let i = 0; i < a.length; i += 3) { this.p.push(a[i], a[i + 1], a[i + 2]); this.n.push(b[i], b[i + 1], b[i + 2]); if (typeof col === 'number') { if (!i) C.setHex(col); } else C.setHex(col(a[i], a[i + 1], a[i + 2])); this.c.push(C.r, C.g, C.b); } return this;
    }
    ball(p, r, col, rot = O3, a = 14, b = 10) { return this.add(new T.SphereGeometry(1, a, b), col, p, rot, r); }
    dot(p, r, col) { return this.ball(p, r, col, O3, 8, 6); }
    limb(p, q, r1, r2, col, s = 8) { const d = V(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); this.add(new T.CylinderGeometry(r2, r1, l, s, 1, true), col, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [e.x, e.y, e.z]); return this.ball(p, r1, col, O3, s, 5).ball(q, r2, col, O3, s, 5); }
    cone(p, d, r, h, col, s = 9) { const u = V(...d).normalize(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(UP, u)); return this.add(new T.ConeGeometry(r, h, s), col, [p[0] + u.x * h / 2, p[1] + u.y * h / 2, p[2] + u.z * h / 2], [e.x, e.y, e.z]); }
    tube(P, r, col, n = 14, s = 8) { return this.add(K.tube(P, r, n, s, false, .5), col); }
    /* Body along a line of rings [x, y, half height, half width] */
    hull(R, col, s = 14) { const p = [], P = (i, j) => { const [x, y, a, b] = R[i], w = j / s * 2 * Math.PI; return [x, y + a * Math.cos(w), b * Math.sin(w)]; }; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < s; j++) { const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j), d = P(i + 1, j + 1); p.push(a, c, b, b, c, d); } const g = new T.BufferGeometry(), ix = {}, v = [], I = []; for (const q of p) { const k = q.map(e => e.toFixed(4)).join(); if (ix[k] === undefined) { ix[k] = v.length / 3; v.push(...q); } I.push(ix[k]); } g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(I); g.computeVertexNormals(); return this.add(g, col); }
    flat(P, d, col, pos = O3, rot = O3, sc = 1) { return this.add(new T.ExtrudeGeometry(new T.Shape(P.map(q => new T.Vector2(...q))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), col, pos, rot, sc); }
    eye(x, y, z, r, c = 0xf8f4e8) { two(k => { this.dot([x, y, k * z], r, c); this.dot([x + r * .4, y + r * .1, k * (z + r * .5)], r * .68, 0x14100e); this.dot([x + r * .75, y + r * .45, k * (z + r * .95)], r * .2, 0xffffff); }); return this; }
    done() { const g = new T.BufferGeometry(); for (const [k, a] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(a), 3)); return g; }
  }
  N.Pen = Pen;
  const geo = (k, f) => K.once('fauna' + k, () => { const b = new Pen(); f(b); return b.done(); }), part = (g, k, f, pos = O3) => { const m = K.mesh(geo(k, f), skin(), pos); m.frustumCulled = false; g.add(m); return m; };
  /* ---------- animals ---------- */
  const wingPart = (g, k, f, pos) => [1, -1].map(s => { const h = new T.Group(); h.position.set(pos[0], pos[1], s * pos[2]); h.scale.z = s; part(h, k, f); g.add(h); return h; });
  const A = {
    duck(g) {
      const Y = 0xf2a81e, GR = 0x1f7a4a; part(g, 'duck', b => {
        b.hull([[-.5, .4, .004, .004], [-.42, .37, .05, .07], [-.28, .3, .13, .16], [-.05, .27, .18, .21], [.16, .28, .18, .19], [.3, .32, .13, .13], [.38, .37, .05, .05], [.4, .38, .004, .004]], (x, y) => x > .1 ? 0x7c4426 : x < -.33 ? 0x26241f : y < .2 ? 0xe8e4d8 : 0xc4beb0, 18);
        b.limb([.25, .36, 0], [.31, .56, 0], .085, .068, GR).ball([.35, .63, 0], [.115, .1, .09], GR); b.add(new T.TorusGeometry(.082, .016, 6, 18).rotateX(HP), 0xffffff, [.275, .43, 0], [0, 0, -.3]);
        b.ball([.5, .605, 0], [.095, .026, .05], Y).ball([.5, .585, 0], [.075, .016, .042], 0xd88a14); b.eye(.4, .665, .066, .02); b.cone([-.43, .4, 0], [-.35, 1, 0], .03, .12, 0x26241f, 7);
      });
      g.legs = part(g, 'duckleg', b => two(k => { b.limb([.02, .16, k * .08], [.03, .03, k * .08], .02, .016, Y, 6); b.flat([[-.03, 0], [.13, -.07], [.15, 0], [.13, .07]], .016, Y, [.03, .014, k * .08], [HP, 0, 0]); }));
      g.wing = wingPart(g, 'duckwing', b => { b.ball([-.13, 0, .012], [.27, .12, .035], (x, y) => x < -.18 ? 0x5c564c : x < -.02 && y < -.02 ? 0x2f5fc0 : 0xa49c8c, [0, 0, -.1]); b.cone([-.3, .02, .012], [-1, .15, 0], .06, .16, 0x5c564c, 7); }, [.1, .33, .185]);
      g.fly = (u, t) => g.wing.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.x = s * u * (-1.35 + .75 * Math.sin(t * 26)); w.scale.set(1 + .25 * u, 1 + 1.2 * u, s); });
    },
    sparrow(g) {
      const br = 0x9a5a2c, dk = 0x4a2c18; part(g, 'sparrow', b => {
        b.hull([[-.34, .36, .004, .004], [-.28, .36, .05, .055], [-.12, .32, .15, .15], [.08, .33, .2, .19], [.24, .39, .17, .16], [.33, .45, .09, .09], [.35, .46, .004, .004]], (x, y) => y < .3 || x > .18 && y < .4 ? 0xe4dcc8 : br, 16);
        b.ball([.24, .57, 0], [.165, .15, .15], (x, y, z) => y > .63 ? 0x8a8c90 : Math.abs(z) > .1 && x > .2 && y < .6 ? 0xf4f0e6 : x > .33 && y < .56 ? 0x1c1614 : y > .56 ? 0x8a4420 : 0xe4dcc8, O3, 20, 16); b.ball([.31, .47, 0], [.07, .09, .075], 0x1c1614);
        b.cone([.38, .57, 0], [1, -.12, 0], .05, .12, 0x3a3634, 8); b.eye(.32, .605, .112, .026, 0x3a2a20);
        b.flat([[0, -.04], [-.3, -.075], [-.31, 0], [-.3, .075], [0, .04]], .03, dk, [-.26, .36, 0], [HP, 0, 0]); two(k => { b.limb([.05, .18, k * .06], [.07, .02, k * .07], .014, .011, 0xc08a70, 5); for (const a of [-.5, 0, .5]) b.limb([.07, .014, k * .07], [.07 + .09 * Math.cos(a), .01, k * .07 + .08 * Math.sin(a)], .01, .006, 0xc08a70, 4); });
      });
      g.wing = wingPart(g, 'sparrowwing', b => { b.ball([-.12, 0, .01], [.24, .1, .04], (x, y) => y > .03 ? br : (Math.floor((x + 1) * 26) % 2 ? dk : 0xb87a44), [0, 0, .12], 22, 10); b.ball([-.02, -.01, .03], [.05, .075, .022], 0xf2ece0, [0, 0, .5]); }, [.1, .36, .165]);
      g.fly = (u, t) => g.wing.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.x = s * u * (-1.35 + .8 * Math.sin(t * 38)); w.scale.set(1 + .2 * u, 1 + 1.3 * u, s); });
    },
    turtle(g) {
      const sk = 0x8a9a4c; part(g, 'turtle', b => {
        const s = new T.SphereGeometry(1, 26, 10, 0, 6.2832, 0, HP); b.add(s, (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x / .4, z / .32), ring = r < .42 ? 0 : 1, q = Math.abs(((a / 6.2832 * (ring ? 9 : 5) + 1) % 1) - .5); return y < .13 ? 0xb08a40 : Math.abs(r - .44) < .05 || q > .44 ? 0x3f3a1c : ring ? 0x6f7a2e : 0x86923a; }, [0, .1, 0], O3, [.4, .26, .32]);
        b.add(new T.CylinderGeometry(1, .93, .06, 26), 0xb8963e, [0, .1, 0], O3, [.42, 1, .34]).add(new T.CylinderGeometry(1, .9, .04, 22), 0xe0cc84, [0, .06, 0], O3, [.37, 1, .29]); b.cone([-.37, .09, 0], [-1, -.1, 0], .04, .14, sk, 7);
      });
      g.head = part(g, 'turtlehead', b => { b.limb([-.08, -.04, 0], [.1, .05, 0], .06, .055, sk).ball([.16, .07, 0], [.1, .075, .075], sk); two(k => b.limb([.08, .075, k * .066], [.0, .02, k * .06], .012, .012, 0xe0c840, 5)); b.eye(.2, .1, .056, .019, 0xf0d860); b.limb([.245, .05, .03], [.245, .05, -.03], .006, .006, 0x4a4a20, 5); }, [.38, .13, 0]);
      g.leg = [[.26, 1], [.26, -1], [-.24, 1], [-.24, -1]].map(([x, k]) => { const m = part(g, 'turtleleg', b => { b.ball([.02, -.03, .06], [.075, .05, .1], sk).ball([.04, -.065, .13], [.085, .025, .05], 0x74843c); }, [x, .09, k * .2]); m.scale.z = k; return m; });
    },
    peacock(g) {
      const bl = 0x1c50c0, gr = 0x1f8a5a; const eyeF = (b, x, y, z, s, rot) => { b.add(new T.CircleGeometry(1, 14), 0x2f9a50, [x, y, z], rot, [s, s * 1.25, 1]); const o = (k, c, e) => two(q => b.add(new T.CircleGeometry(1, 12), c, [x, y, z + q * .004 * e], rot, [s * k, s * k * 1.15, 1])); o(.72, 0xd8a838, 1); o(.52, 0x28b0c0, 2); o(.3, 0x14246a, 3); };
      part(g, 'peacock', b => {
        b.hull([[-.22, .47, .004, .004], [-.16, .46, .08, .08], [0, .44, .14, .125], [.14, .47, .13, .115], [.23, .54, .07, .07], [.26, .56, .004, .004]], (x) => x > .02 ? bl : gr, 16); b.tube([[.17, .48, 0], [.25, .62, 0], [.24, .78, 0], [.26, .9, 0]], .05, bl, 14, 10).ball([.28, .94, 0], [.075, .062, .056], bl);
        two(k => { b.ball([.3, .945, k * .042], [.04, .018, .02], 0xf6f6f0); b.ball([-.03, .47, k * .115], [.16, .09, .028], (x) => Math.floor((x + 1) * 34) % 2 ? 0xe8dcc0 : 0x7a5a3c, [0, 0, -.15], 24, 8); b.ball([-.17, .42, k * .1], [.1, .045, .022], 0xb86a2c, [0, 0, .2]); b.limb([.01, .34, k * .06], [-.02, .19, k * .06], .034, .018, 0x9a8a72, 6).limb([-.02, .19, k * .06], [.02, .015, k * .065], .014, .012, 0x8a8078, 6); for (const a of [-.5, 0, .5]) b.limb([.02, .012, k * .065], [.02 + .09 * Math.cos(a), .008, k * .065 + .07 * Math.sin(a)], .01, .006, 0x8a8078, 4); });
        b.cone([.34, .935, 0], [1, -.2, 0], .022, .08, 0xd8d0bc, 7); b.eye(.31, .95, .046, .012, 0x14100e); for (let i = 0; i < 6; i++) { const a = 1.0 + i * .24, q = [.26 + .13 * Math.cos(a), .99 + .13 * Math.sin(a), (i % 2 ? .012 : -.012)]; b.limb([.265, .985, 0], q, .004, .004, 0x1c3a8a, 4).dot(q, .016, 0x2468d8); }
      });
      g.train = part(g, 'peacocktrain', b => { b.hull([[-.12, .47, .07, .08], [-.4, .36, .06, .13], [-.8, .2, .045, .17], [-1.1, .09, .03, .16], [-1.24, .05, .004, .02]], 0x2a8a4c, 12); for (let i = 0; i < 22; i++) { const u = (i + 1) / 23, x = -.3 - .86 * u, z = (.1 + .07 * u) * Math.sin(i * 2.4), y = .36 + (x + .4) * .4 + .055 + .02 * (1 - u); eyeF(b, x, Math.max(.07, y), z, .036, [-HP + .1, 0, HP]); } });
      g.fan = part(g, 'peacockfan', b => { for (let i = 0; i <= 24; i++) { const a = -.12 + (Math.PI + .24) * i / 24, c = Math.cos(a), s = Math.sin(a), R = .86; b.flat([[-.012, 0], [.012, 0], [.052, R * .86], [0, R], [-.052, R * .86]], .003, i % 2 ? 0x2a8a4c : 0x3a9e58, [0, .0, 0], [0, 0, a - HP]); } for (let r = 0; r < 4; r++) { const n = [9, 13, 17, 23][r], R = [.36, .53, .69, .85][r]; for (let i = 0; i <= n; i++) { const a = -.1 + (Math.PI + .2) * i / n; eyeF(b, R * Math.cos(a), R * Math.sin(a), 0, .034 + .006 * r, [0, 0, a - HP]); } } }, [-.14, .42, 0]); g.fan.rotation.y = HP; g.fan.visible = false;
      g.open = u => { g.fan.visible = u > .03; g.train.visible = u < .5; g.fan.scale.set(Math.max(.05, u), Math.max(.2, u), 1); };
    },
    squirrel(g) {
      const c = 0x9a8468; part(g, 'squirrel', b => {
        b.hull([[-.36, .16, .004, .004], [-.32, .17, .08, .07], [-.18, .2, .15, .13], [.02, .2, .125, .105], [.16, .23, .1, .085], [.24, .27, .06, .06], [.26, .28, .004, .004]], (x, y, z) => { if (y < .13) return 0xf0e8d8; const a = Math.atan2(z, y - .19); return Math.abs(a) < .14 || Math.abs(Math.abs(a) - .62) < .13 ? 0xf6efdc : Math.abs(a) < .95 ? 0x5a4632 : c; }, 40);
        b.ball([.3, .33, 0], [.115, .085, .08], c).ball([.39, .305, 0], [.055, .042, .045], 0xd8c8ac).dot([.44, .315, 0], .014, 0x3a2420); b.eye(.34, .36, .062, .02, 0x14100e); two(k => { b.ball([.25, .41, k * .05], [.022, .036, .024], c); b.ball([-.22, .1, k * .1], [.11, .09, .045], c, [0, 0, .3]); b.ball([-.12, .02, k * .11], [.085, .02, .028], 0xd8c8ac); b.limb([.12, .16, k * .06], [.18, .02, k * .065], .034, .02, c, 7); b.ball([.2, .016, k * .065], [.04, .015, .02], 0xd8c8ac); });
      });
      g.tail = part(g, 'squirreltail', b => { const P = [[0, 0], [-.12, .05], [-.25, .13], [-.37, .24], [-.45, .36], [-.47, .48]]; P.forEach(([x, y], i) => { const r = [.035, .06, .078, .085, .08, .05][i]; b.ball([x, y, 0], [r * 1.25, r, r], i % 2 ? 0xa8947a : 0xc8b89c, [0, 0, -.6 - i * .15], 10, 7); }); for (let i = 0; i < 40; i++) { const u = .1 + .88 * i / 40, j = Math.min(4, Math.floor(u * 5)), f = u * 5 - j, x = P[j][0] + (P[j + 1][0] - P[j][0]) * f, y = P[j][1] + (P[j + 1][1] - P[j][1]) * f, a = i * 2.4; b.cone([x, y, 0], [-.7 + .5 * Math.cos(a), .5 + .6 * Math.cos(a), Math.sin(a)], .02, .13, i % 3 ? 0xb8a688 : 0xe8dcc4, 4); } }, [-.33, .17, 0]);
    },
    dolphin(g) {
      const c = 0x78848e; part(g, 'dolphin', b => {
        b.hull([[-.4, 0, .035, .03], [-.3, 0, .06, .05], [-.12, 0, .11, .095], [.05, 0, .125, .11], [.17, .005, .11, .1], [.25, .02, .085, .08], [.285, .02, .05, .05], [.3, .015, .004, .004]], (x, y) => y < -.045 ? 0xc4ccd0 : c, 18); b.ball([.24, .035, 0], [.075, .07, .068], c);
        b.limb([.27, -.012, 0], [.52, -.012, 0], .026, .015, 0x8a969e, 8).limb([.27, -.036, 0], [.51, -.032, 0], .022, .012, 0xb8c2c8, 8); for (let i = 0; i < 7; i++) two(k => b.cone([.36 + i * .022, -.018, k * .014], [0, -1, 0], .004, .014, 0xffffff, 4)); two(k => { b.limb([.3, -.02, k * .034], [.22, .0, k * .072], .005, .005, 0x3a444c, 5); b.dot([.245, .022, k * .074], .0085, 0x14100e); b.flat([[.03, 0], [-.05, 0], [-.13, .1], [-.09, .16], [-.02, .15]], .016, 0x66727c, [.13, -.075, k * .07], [k * (HP - .55), 0, 0], [1, k, 1]); });
        b.flat([[.08, 0], [-.1, 0], [-.09, .035], [-.04, .05]], .018, 0x66727c, [-.06, .105, 0]); b.ball([.2, .1, 0], [.012, .005, .006], 0x2a343c);
      });
      g.tail = part(g, 'dolphintail', b => { b.hull([[.02, 0, .035, .03], [-.08, 0, .024, .018], [-.14, 0, .012, .02]], c, 10); b.flat([[.02, 0], [-.1, .16], [-.13, .15], [-.075, 0], [-.13, -.15], [-.1, -.16]], .016, 0x66727c, [-.1, 0, 0], [HP, 0, 0]); }, [-.39, 0, 0]);
      g.swim = t => { g.tail.rotation.z = .4 * Math.sin(t); };
    },
    rohu(g) {
      part(g, 'rohu', b => {
        b.hull([[-.36, 0, .035, .02], [-.26, .005, .07, .035], [-.08, .01, .135, .07], [.1, .01, .14, .08], [.26, 0, .1, .065], [.36, -.015, .055, .042], [.4, -.02, .004, .004]], (x, y) => y < -.05 ? 0xf4ecd8 : x > .22 ? 0xb8a878 : (Math.floor((x + 2) * 22) + Math.floor((y + 1) * 26)) % 2 ? 0xd8c48c : 0xb8a068, 30);
        const f = 0xd8503a; b.flat([[.12, 0], [.08, .13], [-.04, .1], [-.14, .02], [-.14, -.02]], .012, 0xb86a4a, [0, .13, 0]); b.flat([[.04, 0], [-.05, -.1], [-.1, -.03], [-.06, 0]], .012, f, [-.02, -.115, 0]).flat([[.03, 0], [-.05, -.09], [-.08, -.01]], .012, f, [-.2, -.075, 0]); two(k => b.flat([[0, .02], [-.13, .0], [-.12, -.07], [-.02, -.03]], .01, f, [.2, -.045, k * .075], [0, -k * .45, 0])); b.eye(.3, .025, .05, .026); two(k => b.limb([.24, .07, k * .058], [.235, -.06, k * .05], .006, .006, 0x7a6a44, 5));
      });
      g.tail = part(g, 'rohutail', b => b.hull([[.02, 0, .035, .02], [-.05, 0, .03, .012], [-.06, 0, .004, .004]], 0xb8a068, 8).flat([[.0, .025], [-.17, .16], [-.12, 0], [-.17, -.16], [0, -.025]], .014, 0xd8503a, [-.03, 0, 0]), [-.36, 0, 0]);
      g.swim = t => { g.tail.rotation.y = .5 * Math.sin(t); };
    },
    frog(g) {
      const c = 0x5a9e34, d = 0x35661f, p = 0xeae6b8; part(g, 'frog', b => {
        b.ball([-.04, .24, 0], [.35, .19, .24], (x, y) => y < .17 ? p : c, [0, 0, .34], 20, 14).ball([.24, .35, 0], [.2, .125, .2], (x, y) => y < .315 ? p : c, [0, 0, .1], 18, 14); b.eye(.28, .47, .12, .068, 0xf0c040); for (const [x, y, z] of [[-.1, .425, .06], [-.22, .325, -.07], [0, .435, -.08], [-.3, .24, .06], [-.12, .36, -.15], [-.14, .35, .16]]) b.ball([x, y, z], [.045, .022, .036], d, [0, 0, .5], 8, 6); two(k => { b.limb([.2, .24, k * .19], [.3, .11, k * .27], .045, .034, c).limb([.3, .11, k * .27], [.29, .03, k * .24], .03, .022, d); for (const a of [-.4, 0, .4]) b.limb([.29, .02, k * .24], [.29 + .09 * Math.cos(a), .012, k * .24 + .09 * Math.sin(a)], .012, .009, d, 5); b.limb([.42, .3, k * .05], [.34, .305, k * .15], .007, .007, d, 5); });
      });
      g.leg = [1, -1].map(k => { const m = part(g, 'frogleg', b => { b.ball([0, -.02, .1], [.23, .11, .09], c, [0, .3, .35]).limb([.16, .04, .17], [-.14, -.11, .18], .05, .035, c).limb([-.14, -.13, .18], [.22, -.15, .25], .034, .02, d); for (const a of [-.35, 0, .35]) b.limb([.22, -.155, .25], [.22 + .15 * Math.cos(a), -.168, .25 + .15 * Math.sin(a)], .014, .01, d, 5); }, [-.16, .18, k * .15]); m.scale.z = k; return m; });
      /* u = 1: legs stretched out behind, as in a jump or while swimming */
      g.stretch = u => g.leg.forEach(m => { m.rotation.z = -u * .9; m.scale.x = 1 + .0 * u; m.position.x = -.16 - .16 * u; });
    },
    deer(g) {
      const c = 0xc07a3e, w = 0xf6f0e2, d = 0x4a2e1a; part(g, 'deer', b => {
        b.hull([[-.4, .64, .004, .004], [-.37, .63, .1, .09], [-.22, .62, .165, .14], [0, .6, .15, .135], [.18, .62, .17, .13], [.29, .66, .12, .09], [.34, .68, .004, .004]], (x, y) => y < .49 ? w : c, 20); for (let i = 0; i < 12; i++) two(k => { const u = -.3 + .5 * (i % 6) / 5, a = .4 + .45 * (i > 5) + .12 * rnd(i, 3), r = Math.sqrt(1 - (u / .42) ** 2); b.ball([u, .61 + .162 * r * Math.cos(a), k * .142 * r * Math.sin(a) * 1.02], .017, w, O3, 7, 5); });
        two(k => { for (const [x, q] of [[.21, .02], [-.26, -.03]]) { b.limb([x, .56, k * .08], [x + q, .3, k * .085], .06, .03, c).limb([x + q, .3, k * .085], [x + q * .4, .05, k * .085], .026, .019, c).ball([x + q * .4 + .01, .027, k * .085], [.032, .027, .024], d, O3, 8, 6); } }); b.ball([-.39, .62, 0], [.035, .09, .035], w, [0, 0, -.3]);
      });
      g.head = part(g, 'deerhead', b => { b.limb([-.04, -.03, 0], [.13, .25, 0], .1, .062, c).ball([.19, .29, 0], [.12, .07, .065], c, [0, 0, -.35]).ball([.28, .245, 0], [.05, .04, .045], w, [0, 0, -.35]).dot([.325, .238, 0], .019, 0x14100e); b.eye(.2, .315, .052, .017, 0x14100e); two(k => { b.ball([.1, .35, k * .1], [.032, .036, .078], c, [k * -.4, 0, 0], 10, 7); b.tube([[.12, .35, k * .03], [.04, .52, k * .12], [.08, .7, k * .16], [.15, .82, k * .12]], .014, 0xd8c096, 14, 6).limb([.06, .46, k * .08], [.18, .52, k * .1], .012, .006, 0xd8c096, 5).limb([.08, .68, k * .16], [.02, .8, k * .2], .012, .006, 0xd8c096, 5); }); }, [.29, .68, 0]);
    }
  };
  N.names = Object.keys(A);
  N.animal = (root, name, size = .2) => { const g = new T.Group(); A[name](g); g.scale.setScalar(size); g.kind = name; root.add(g); return g; };
  /* ---------- things ---------- */
  const X = {
    can(b) { const c = 0x2f7fd8, d = 0x2460aa; b.add(K.lathe([[0, .02], [.24, .02], [.25, .06], [.25, .46], [.22, .5], [.2, .5], [.2, .4], [0, .4]], 24), (x, y) => y < .39 || Math.hypot(x, 0) > .3 ? c : 0x7ac0ea); b.limb([-.2, .16, 0], [-.56, .5, 0], .05, .032, d).add(new T.CylinderGeometry(.1, .035, .1, 14), d, [-.6, .54, 0], [0, 0, .8]); b.add(K.tube([[-.18, .48, 0], [-.1, .72, 0], [.12, .72, 0], [.2, .48, 0]], .026, 16, 8), d).add(K.tube([[.24, .42, 0], [.42, .38, 0], [.4, .16, 0], [.24, .12, 0]], .026, 16, 8), d); },
    pot(b) { const g = K.lathe([[0, 0], [.13, 0], [.26, .12], [.3, .28], [.24, .44], [.17, .5], [.2, .57], [.17, .575], [.145, .5], [.21, .42], [.26, .28], [.22, .14], [0, .04]], 26); b.add(g, (x, y, z) => z > .1 && Math.hypot(x, y - .28) < .15 ? 0x4a2212 : 0xc0663a, [0, .28, -.24], [HP, 0, 0]); b.add(new T.CircleGeometry(.145, 20), 0x2a140c, [0, .28, .2]); for (const z of [.02, .1]) b.add(new T.TorusGeometry(.292 - z * .5, .012, 6, 26), 0xe8a878, [0, .28, z]); },
    nestbox(b) { const w = 0xc89058, d = 0x8a5a30; b.limb([0, 0, -.06], [0, .62, -.06], .035, .035, 0x6a4a2c, 8); b.add(K.rbox(.36, .4, .28, .012, 1), w, [0, .78, 0]); b.add(new T.CylinderGeometry(.075, .075, .012, 20).rotateX(HP), 0x24140a, [0, .83, .142]).add(new T.TorusGeometry(.078, .012, 6, 20), d, [0, .83, .144]); b.limb([0, .72, .14], [0, .72, .24], .014, .014, d, 6); two(k => b.add(K.rbox(.29, .03, .4, .008, 1), 0xb5432e, [k * .118, 1.035, .02], [0, 0, -k * .55])); b.add(new T.CylinderGeometry(.0, .18, .1, 4, 1).rotateY(Math.PI / 4), w, [0, 1.0, 0], O3, [1, 1, .9]); },
    seeds(b) { b.add(K.lathe([[0, 0], [.3, 0], [.42, .1], [.44, .13], [.4, .13], [.3, .06], [0, .06]], 26), 0xb5623a).ball([0, .06, 0], [.33, .1, .33], 0xe0b048, O3, 16, 8); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .3 * Math.sqrt(i / 46); b.ball([r * Math.cos(a), .065 + .1 * Math.sqrt(Math.max(0, 1 - (r / .33) ** 2)), r * Math.sin(a)], [.036, .018, .02], i % 3 ? 0xf2d070 : 0xc88a30, [0, i, 0], 6, 4); } },
    stone(b) { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 1 + .22 * (LAB.noise.noise(v.x * 1.7 + 5, v.y * 1.7 + v.z * 1.3) - .5); p.setXYZ(i, v.x * k, Math.min(.8, v.y * k), v.z * k); } g.computeVertexNormals(); b.add(g, (x, y, z) => mix(0x8f9498, y > .5 ? 0xb4b8b4 : 0x6a7074, .55 * fbm(x * 7 + 3, z * 7 + y * 5)), [0, .34, 0], O3, [.36, .36, .3]); },
    log(b) { b.add(new T.CylinderGeometry(.14, .16, 1, 14).rotateZ(HP), (x, y) => y > .2 ? 0x8a6a48 : 0x6a4c32, [0, .14, 0]); two(k => b.add(new T.CylinderGeometry(.13, .13, .01, 14).rotateZ(HP), 0xd0a870, [k * .503, .14, 0])); b.limb([.2, .24, 0], [.3, .42, .05], .04, .025, 0x6a4c32, 6); },
    weed(b) { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .1 * Math.sqrt(i), h = .65 + .35 * rnd(i, 4), at = u => [r * Math.cos(a) + .07 * Math.sin(u * 5 + i), h * u, r * Math.sin(a) * .7 + .05 * Math.cos(u * 4 + i)]; b.tube([0, .25, .5, .75, 1].map(at), .013, 0x2f7a3a, 10, 5); for (let k = 1; k < 10; k++) for (let n = 0; n < 3; n++) { const w = n * 2.1 + k, q = at(k / 10); b.cone(q, [Math.cos(w), .55, Math.sin(w)], .022, .13, n % 2 ? 0x58b048 : 0x3f9a4a, 4); } } },
    tuft(b) { for (let i = 0; i < 40; i++) { const a = i * 2.4, r = .3 * Math.sqrt(i / 40), h = .5 + .5 * rnd(i, 2), t = .14 + .22 * rnd(i, 4), c = Math.cos(a), s = Math.sin(a), at = u => V(r * c + t * u * u * c, h * (u - .12 * u * u), r * s + t * u * u * s), sd = V(-s, 0, c), p = [], w = [.026, .024, .015, .001]; for (let k = 0; k < 3; k++) { const q = at(k / 3), e = at((k + 1) / 3), q1 = q.clone().addScaledVector(sd, w[k]), q2 = q.clone().addScaledVector(sd, -w[k]), e1 = e.clone().addScaledVector(sd, w[k + 1]), e2 = e.clone().addScaledVector(sd, -w[k + 1]); for (const v of [q1, q2, e1, e1, q2, e2]) p.push(v.x, v.y, v.z); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, j) => [c * .3, .9, s * .3][j % 3]), 3)); b.add(g, i % 3 ? 0x6cb43c : 0x4a9030); if (i % 9 === 4) { const q = at(1); b.dot([q.x, q.y, q.z], .05, i % 2 ? 0xf2d040 : 0xf6f2f0); } } },
    reed(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .16 * Math.sqrt(i / 9), h = .7 + .3 * rnd(i, 2), x = r * Math.cos(a), z = r * Math.sin(a), e = [x * 1.8, h, z * 1.8]; b.limb([x, 0, z], e, .012, .009, 0x5a9a3a, 5); if (i % 2) b.limb([e[0], h - .02, e[2]], [e[0], h + .13, e[2]], .028, .026, 0x7a4a24, 7); b.cone([x, .02, z], [Math.cos(a + 1) * .35, 1, Math.sin(a + 1) * .35], .022, h * .85, 0x6cb04a, 4); } },
    bucket(b) { b.add(K.lathe([[0, .02], [.24, .02], [.33, .5], [.35, .52], [.32, .52], [.3, .44], [0, .44]], 26), (x, y) => y > .425 && y < .455 && Math.abs(x) < .29 ? 0x6ec0e8 : 0xd8453a); b.add(K.tube([[-.34, .5, 0], [-.3, .72, .05], [0, .8, .08], [.3, .72, .05], [.34, .5, 0]], .014, 20, 6), 0x9aa4ac); },
    shoal(b) { for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .42 * Math.sqrt((i + .5) / 11), x = r * Math.cos(a) * 1.2, y = r * Math.sin(a) * .7, z = .12 * (rnd(i, 3) - .5); b.ball([x, y, z], [.09, .034, .02], (X, Y) => Y > y + .008 ? 0x4a86b8 : 0xeef4f8, O3, 10, 7); b.flat([[0, 0], [-.055, .036], [-.055, -.036]], .006, 0x7ab0d0, [x - .08, y, z]); b.dot([x + .058, y + .008, z + .015], .009, 0x14100e); } }
  };
  N.things = Object.keys(X); N.thingGeo = k => geo('T' + k, X[k]);
  N.thing = (root, name, size = .2, pos = O3, turn = 0) => { const m = K.mesh(N.thingGeo(name), skin(), pos); m.scale.setScalar(size); m.rotation.y = turn; m.frustumCulled = false; root.add(m); return m; };
  N.bugs = (root, n = 8) => { const g = new Pen().ball([0, 0, 0], [.5, .22, .22], 0x2a2a30, O3, 7, 5).done(), w = new T.CircleGeometry(.62, 8).scale(.6, 1, 1).rotateX(-HP).translate(0, 0, .62), q = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0x665544, side: T.DoubleSide, roughness: .6 }), B = new T.InstancedMesh(g, skin(), n), W = [1, -1].map(() => new T.InstancedMesh(w, q, n)), o = new T.Object3D(); for (const m of [B, ...W]) { m.frustumCulled = false; m.count = 0; root.add(m); } return { put(L, t = 0) { const c = Math.min(n, L.length); for (let i = 0; i < c; i++) { const [x, y, z, s = .012] = L[i], f = .5 + .7 * Math.sin(t * 22 + i * 2); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(0, i * 1.9 + t * .6, 0); o.updateMatrix(); B.setMatrixAt(i, o.matrix); W.forEach((m, k) => { o.scale.set(s, s, k ? -s : s); o.rotation.x = (k ? 1 : -1) * f; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); } for (const m of [B, ...W]) { m.count = c; m.instanceMatrix.needsUpdate = true; } } }; };
  /* ---------- the four needs ---------- */
  N.NEED = ['food', 'water', 'air', 'shelter'];
  N.icon = (c, k, x, y, r, col = '#fff') => { c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = col; c.lineWidth = .16; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (k === 'food') { c.moveTo(0, -.3); c.bezierCurveTo(-.3, -.62, -.85, -.4, -.75, .1); c.bezierCurveTo(-.68, .6, -.35, .85, 0, .68); c.bezierCurveTo(.35, .85, .68, .6, .75, .1); c.bezierCurveTo(.85, -.4, .3, -.62, 0, -.3); c.fill(); c.beginPath(); c.moveTo(0, -.32); c.quadraticCurveTo(.02, -.7, .22, -.88); c.stroke(); } else if (k === 'water') { c.moveTo(0, -.88); c.bezierCurveTo(.2, -.4, .62, -.05, .62, .28); c.arc(0, .28, .62, 0, Math.PI); c.bezierCurveTo(-.62, -.05, -.2, -.4, 0, -.88); c.fill(); } else if (k === 'air') { [[-.4, .35], [0, .62], [.4, .2]].forEach(([v, e]) => { c.beginPath(); c.moveTo(-.8, v); c.bezierCurveTo(-.3, v - .28, .05, v + .28, e, v); c.arc(e, v - .17, .17, HP, -HP * .9, true); c.stroke(); }); } else { c.moveTo(-.85, .02); c.lineTo(0, -.78); c.lineTo(.85, .02); c.lineTo(.58, .02); c.lineTo(.58, .75); c.lineTo(.2, .75); c.lineTo(.2, .28); c.lineTo(-.2, .28); c.lineTo(-.2, .75); c.lineTo(-.58, .75); c.lineTo(-.58, .02); c.closePath(); c.fill(); } c.restore(); };
  const COL = { food: '#e8622a', water: '#2f8ee0', air: '#48b8c8', shelter: '#9a6ad0' };
  N.needs = (root, pos, w = .5) => { const h = w * .38, s = K.screen(w, h, 900), g = new T.Group(); g.add(s, K.mesh(K.rbox(w + .024, h + .024, .016, .008), M.satin(0x7a4a28), [0, 0, -.0095])); g.position.set(...pos); root.add(g); g.put = (L, bar = null) => s.set(L.map(v => typeof v === 'number' ? Math.round(v * 24) : v).join() + (bar === null ? '' : 'b' + Math.round(bar * 40)), (c, W, H) => { const f = 'system-ui,sans-serif', hh = bar === null ? H : H * .8; c.fillStyle = '#0d2b45'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; N.NEED.forEach((k, i) => { const v = L[i], x = W * (i + .5) / 4, y = hh * .41, r = Math.min(W * .098, hh * .3); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = v === 'ok' ? '#1f9a48' : v === 'no' ? '#c8321e' : '#23465f'; c.fill(); if (typeof v === 'number' && v > 0) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -HP, -HP + 6.2832 * Math.min(1, v)); c.closePath(); c.fillStyle = COL[k]; c.fill(); } c.lineWidth = 6; c.strokeStyle = v === 'ok' ? '#8df0a8' : v === 'no' ? '#ffb0a0' : '#7fa8c0'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); N.icon(c, k, x, y, r * .62); if (v === 'ok' || v === 'no') { const X0 = x + r * .72, Y0 = y - r * .72, q = r * .36; c.beginPath(); c.arc(X0, Y0, q, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = v === 'ok' ? '#1f9a48' : '#c8321e'; c.lineWidth = 9; c.beginPath(); if (v === 'ok') { c.moveTo(X0 - q * .5, Y0); c.lineTo(X0 - q * .1, Y0 + q * .42); c.lineTo(X0 + q * .55, Y0 - q * .42); } else { c.moveTo(X0 - q * .4, Y0 - q * .4); c.lineTo(X0 + q * .4, Y0 + q * .4); c.moveTo(X0 + q * .4, Y0 - q * .4); c.lineTo(X0 - q * .4, Y0 + q * .4); } c.stroke(); } c.fillStyle = '#fff'; c.font = `800 ${hh * .2}px ${f}`; c.fillText(k, x, hh * .93, W * .24); }); if (bar !== null) { c.fillStyle = '#061826'; c.fillRect(0, hh * 1.0, W, H - hh); c.fillStyle = '#bfe4f0'; c.font = `800 ${H * .13}px ${f}`; c.textAlign = 'left'; c.fillText('air left', W * .03, H * .955); const x0 = W * .27, l = W * .69; c.fillStyle = '#23465f'; c.fillRect(x0, H * .855, l, H * .1); c.fillStyle = bar < .3 ? '#ff5a3a' : '#5ad8ee'; c.fillRect(x0, H * .855, l * Math.max(0, bar), H * .1); } }); return g; };
  /* ---------- cut ground and water ---------- */
  N.front = (h, x0, x1, z, bottom, n = 170, soil = [0x5a3a22, 0x7a5232, 0x946a42, 0x8a6a4c]) => { const p = [], c = [], I = [], m = 12, C = new T.Color(); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y1 = h(x, z); for (let j = 0; j <= m; j++) { const u = Math.pow(j / m, 1.4), y = y1 + (bottom - y1) * u, d = y1 - y, k = Math.min(2.99, d / .11 + .5 * fbm(x * 5, y * 5)), a = Math.floor(k); C.setHex(mix(mix(soil[a], soil[a + 1], k - a), 0x3a2616, .35 * fbm(x * 17, y * 21))); p.push(x, y, z); c.push(C.r, C.g, C.b); if (i < n && j < m) { const q = i * (m + 1) + j, r = q + m + 1; I.push(q, q + 1, r, r, q + 1, r + 1); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(I); g.computeVertexNormals(); const q = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .97, envMapIntensity: .25, side: T.DoubleSide })); q.receiveShadow = true; return q; };
  N.pane = (h, level, x0, x1, z, mat, n = 90) => { const g = new T.BufferGeometry(), p = new Float32Array((n + 1) * 6), I = []; for (let i = 0; i < n; i++) I.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array((n + 1) * 4), 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array((n + 1) * 6).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); g.setIndex(I); const m = new T.Mesh(g, mat), H = Array.from({ length: n + 1 }, (_, i) => h(x0 + (x1 - x0) * i / n, z)); m.frustumCulled = false; m.level = v => { for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = Math.min(H[i], v); p.set([x, y, z, x, Math.max(y, v), z], i * 6); g.attributes.uv.setXY(2 * i, 0, Math.max(0, 1 - (v - y) / .5)); g.attributes.uv.setXY(2 * i + 1, 0, 1); } g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true; }; m.level(level); return m; };
  const open = (span, kind, near = 9, far = 50) => { const S = LAB.engine.stage(span), root = S.root, g = new T.Group(), c = { mild: 0xc4def0, wet: 0xc8dcd8, sea: 0xc0e2f0 }[kind]; root.add(g); const d = new T.Mesh(new T.SphereGeometry(60, 32, 20), new T.MeshBasicMaterial({ map: F.sky(kind), side: T.BackSide, fog: false, depthWrite: false })); d.renderOrder = -10; root.add(d); S.scene.fog = new T.Fog(c, near, far); S.scene.background = new T.Color(c); S.scene.traverse(e => { if (e.isHemisphereLight) { e.color.setHex(0xd6eaff); e.groundColor.setHex(0x7a7a58); e.intensity = .66; } if (e.isDirectionalLight) { if (e.castShadow) { e.color.setHex(0xfff0d4); e.intensity = 1.3; } else e.intensity = .18; } }); return { scene: S.scene, root, s0: { root }, g, b: new K.Batch(), S }; };
  const clearWater = (c, o, dbl) => new T.MeshPhysicalMaterial({ color: c, roughness: .1, metalness: .05, transparent: true, opacity: o, envMapIntensity: .9, depthWrite: false, side: dbl ? T.DoubleSide : T.FrontSide });
  /* green edge along the top of a cut face */
  const turf = (h, x0, x1, z, skip, c = 0x5a9a34, n = 150) => { const p = [], I = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = h(x, z), d = skip(x, y) ? 0 : .016 + .014 * fbm(x * 30, 2); p.push(x, y + .002, z + .003, x, y - d, z + .003); if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: .95, side: T.DoubleSide, envMapIntensity: .3 })); };
  const pebbles = (root, L) => { const I = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: .9, flatShading: true, envMapIntensity: .3 }), L.length), o = new T.Object3D(), c = new T.Color(); L.forEach(([x, y, z, s, k], i) => { o.position.set(x, y, z); o.scale.set(s, s * .75, s * .8); o.rotation.set(i, i * 2, 0); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, c.setHex([0xa8a296, 0xc4b494, 0x8a8e90, 0xb49a7a][(k === undefined ? i : k) % 4])); }); I.receiveShadow = true; I.frustumCulled = false; root.add(I); return I; };
  N.pebbles = pebbles;

  /* ---------- garden with a hollow: B.G = { h(x, z), Z (cut), D (depth), R (half width), Y0 (lawn in front), water(level 0..1), y(level) } ---------- */
  const garden = span => {
    const B = open(span, 'mild'), { root, b } = B, Z = .2, D = .2, R = .43, Y0 = -.23, h = (x, z) => { const q = Math.hypot(x / R, (z - Z) / .4); return -D * (1 - st(q, .3, 1)) + (q > 1 ? .012 * (fbm(x * 4, z * 4) - .5) * Math.min(1, (q - 1) * 4) : 0); };
    const col = (x, z, y) => { const n = fbm(x * 6, z * 6); return y < -.03 ? n > .5 ? 0xb08a5c : 0xa07a50 : n > .52 ? 0x74b444 : n > .42 ? 0x66a63c : 0x5a9834; };
    root.add(LAB.land(-1.7, 1.7, -1.2, Z, 124, 50, h, col), LAB.land(-13, 13, -22, -1.2, 70, 40, (x, z) => (z < -5 ? (-z - 5) * .1 * fbm(x * .16, z * .16) : 0) - .004, col), LAB.land(-5, 5, Z, 3, 40, 14, () => Y0, (x, z) => fbm(x * 5, z * 5) > .5 ? 0x6aaa3e : 0x5c9c36), N.front(h, -1.7, 1.7, Z, Y0), turf(h, -1.7, 1.7, Z, (x, y) => y < -.03));
    pebbles(root, Array.from({ length: 40 }, (_, i) => { const x = -1.5 + 3 * rnd(i, 1), y = h(x, Z) - .04 - (h(x, Z) - Y0 - .06) * rnd(i, 2); return [x, y, Z, .008 + .014 * rnd(i, 3), i]; }));
    /* fence, trees and bushes */
    for (let i = 0; i < 27; i++) { const x = -1.95 + i * .15; b.add(K.rbox(.075, .3, .016, .006, 1), M.matte(0xf2ead8), [x, .15, -.72]).add(new T.ConeGeometry(.053, .05, 4).rotateY(Math.PI / 4), M.matte(0xf2ead8), [x, .325, -.72], O3, [1, 1, .22]); } for (const y of [.1, .22]) b.add(K.box(4, .03, .014), M.matte(0xd8ccb0), [0, y, -.733]);
    const W = []; for (let i = 0; i < 26; i++) W.push([(rnd(i, 1) - .5) * 14, -.05, -3 - 6 * rnd(i, 2), .9 + .7 * rnd(i, 3), i]); W.push([-1.25, 0, -1.25, .78, 3], [1.3, 0, -1.35, .85, 5]); F.wood(root, 'leaf', W);
    const wt = clearWater(0x3496d0, .72), wp = new T.MeshBasicMaterial({ color: 0x1f7fc4, transparent: true, opacity: .56, depthWrite: false, side: T.DoubleSide }), top = new T.Mesh(new T.PlaneGeometry(2 * R, .42).rotateX(-HP), wt), pane = N.pane(h, -.5, -R, R, Z + .001, wp); top.renderOrder = 4; pane.renderOrder = 6; root.add(top, pane); let was = null;
    const y = L => -D + .19 * L; B.G = { h, Z, D, R, Y0, y, water(L) { L = Math.round(L * 400) / 400; if (L === was) return; was = L; top.visible = pane.visible = L > .02; top.position.set(0, y(L), Z - .21); pane.level(y(L)); } }; B.G.water(0); return B;
  };
  /* ---------- pond seen from the bank: B.D = { h(x, z), rx, rz, edge(x, z) → below 1 inside the pond }, water level y = 0 ---------- */
  const pond = span => {
    const B = open(span, 'mild'), { root } = B, rx = .5, rz = .33, edge = (x, z) => Math.hypot(x / rx, z / rz) + .1 * (fbm(x * 4 + 3, z * 4) - .5), h = (x, z) => { const q = edge(x, z); return q < 1 ? -.13 * (1 - st(q, .35, 1)) - .004 : .045 * st(q, 1, 1.35) + .02 * (fbm(x * 3, z * 3) - .4) * st(q, 1.2, 2) + (z < -4 ? (-z - 4) * .1 * fbm(x * .2, z * .2) : 0); };
    const col = (x, z, y) => { const n = fbm(x * 6, z * 6), q = edge(x, z); return q < .98 ? n > .5 ? 0x9a8458 : 0x867248 : q < 1.12 + .08 * n ? 0xa88a5c : n > .54 ? 0x7cb84a : n > .44 ? 0x6cab40 : 0x5e9c38; };
    root.add(LAB.land(-1.6, 1.6, -1.2, 1.2, 100, 76, h, col), LAB.land(-13, 13, -22, -1.2, 50, 28, (x, z) => h(x, z) - .012, col));
    const w = new T.Mesh(new T.CircleGeometry(1, 60).rotateX(-HP).scale(rx * 1.12, 1, rz * 1.12), clearWater(0x3a9cc4, .5)); w.renderOrder = 3; root.add(w);
    const W = []; for (let i = 0; i < 26; i++) W.push([(rnd(i, 1) - .5) * 15, -.05, -2.6 - 6 * rnd(i, 2), .8 + .7 * rnd(i, 3), i]); W.push([-1.15, .02, -.95, .62, 2], [-.42, .02, -1.5, .7, 9], [1.35, .02, -1.2, .75, 5]); F.wood(root, 'leaf', W);
    const re = F.dots ? new T.InstancedMesh(N.thingGeo('reed'), skin(), 5) : null, o = new T.Object3D(); [[-.36, -.27, .3], [-.27, -.32, .34], [.18, -.34, .3], [.3, -.29, .32], [.03, -.35, .25]].forEach(([x, z, s], i) => { o.position.set(x, h(x, z) - .01, z); o.scale.setScalar(s); o.rotation.y = i; o.updateMatrix(); re.setMatrixAt(i, o.matrix); }); re.castShadow = true; re.frustumCulled = false; root.add(re);
    for (const [x, z, s, a] of [[.2, .17, .2, 1], [-.24, .02, .17, 3]]) { const m = K.mesh(F.geo('lotus'), F.mat(), [x, .001, z], [0, a, 0]); m.scale.setScalar(s); root.add(m); }
    const gr = new T.InstancedMesh(N.thingGeo('tuft'), skin(), 20); let k = 0; for (let i = 0; i < 60 && k < 20; i++) { const x = -1.4 + 2.8 * rnd(i, 7), z = -1 + 1.9 * rnd(i, 8); if (edge(x, z) < 1.3 || z > -.1 && z < .5 && Math.abs(x) < .82) continue; o.position.set(x, h(x, z) - .004, z); o.scale.setScalar(.05 + .05 * rnd(i, 9)); o.rotation.y = i; o.updateMatrix(); gr.setMatrixAt(k++, o.matrix); } gr.count = k; gr.frustumCulled = false; gr.receiveShadow = true; root.add(gr);
    pebbles(root, Array.from({ length: 44 }, (_, i) => { const a = i * 2.4, q = 1.06 + .12 * rnd(i, 1), x = rx * q * Math.cos(a), z = rz * q * Math.sin(a); return [x, h(x, z) + .004, z, .008 + .014 * rnd(i, 2), i]; }));
    B.D = { h, rx, rz, edge }; return B;
  };
  /* ---------- river cut open: B.V = { h(x, z), S (water level), Z (cut), wave(t) } ---------- */
  const river = span => {
    const B = open(span, 'sea', 12, 60), { root } = B, S = .3, Z = .13, bank = z => z > -.6 ? 0 : -.22 * (-z - .6) * (1 - .5 * st(-z, 3, 14)), h = (X, z) => { const x = X - bank(z); return .365 - .195 * st(x, -.24, -.02) - .25 * st(x, -.02, .22) - .09 * st(x, .42, .58) + (x < -.24 ? .016 * (fbm(X * 4, z * 4) - .4) : 0) + (z < -9 ? st(-z, 9, 18) * (.6 + 1.6 * fbm(X * .14 + 3, z * .1)) : 0); };
    const col = (x, z, y) => { const n = fbm(x * 5, z * 5); return y < S - .01 ? n > .5 ? 0xb49a68 : 0xa08858 : y < S + .035 ? 0xd2b880 : z < -12 ? 0x6a9478 : n > .52 ? 0x72b244 : n > .42 ? 0x64a43a : 0x589632; };
    root.add(LAB.land(-1.9, 1.9, -1.2, Z, 150, 40, h, col), LAB.land(-16, 16, -24, -1.2, 90, 50, (x, z) => h(x, z) - .004, col), N.front(h, -1.9, 1.9, Z, -1.3), turf(h, -1.9, 1.9, Z, (x, y) => y < S + .03));
    pebbles(root, [...Array.from({ length: 46 }, (_, i) => { const x = -1.6 + 3.2 * rnd(i, 1), y = h(x, Z) - .04 - .5 * rnd(i, 2); return [x, y, Z, .01 + .016 * rnd(i, 3), i]; }), ...Array.from({ length: 40 }, (_, i) => { const x = .05 + 1.7 * rnd(i, 4), z = -.4 + .5 * rnd(i, 5); return [x, h(x, z), z, .01 + .022 * rnd(i, 6), i]; })]);
    const deep = new T.Mesh(new T.BufferGeometry(), null), bm = new T.MeshBasicMaterial({ map: K.canvasTex(8, 256, (c, w, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6cc4d8'); g.addColorStop(.35, '#3f9cba'); g.addColorStop(1, '#1c5a7c'); c.fillStyle = g; c.fillRect(0, 0, w, H); }), side: T.DoubleSide }), back = N.pane(h, S - .004, -.17, 1.9, -.46, bm, 120); root.add(back);
    const top = new T.Mesh(new T.PlaneGeometry(34, 24).rotateX(-HP), clearWater(0x3f9cc8, .86)); top.material.envMapIntensity = .3; top.material.roughness = .3; top.position.set(4, S, Z - 12); top.renderOrder = 4; root.add(top); const pane = N.pane(h, S, -.17, 1.9, Z + .001, clearWater(0x4ab0d8, .2, true), 120); pane.renderOrder = 6; root.add(pane); const line = new T.Mesh(new T.PlaneGeometry(2.06, .006), new T.MeshBasicMaterial({ color: 0xe8fafF, transparent: true, opacity: .8 })); line.position.set(.88, S, Z + .003); line.renderOrder = 7; root.add(line);
    const W = []; for (let i = 0; i < 40; i++) { const z = -2.2 - 7 * rnd(i, 2), x = bank(z) - .7 - 7 * rnd(i, 1); W.push([x, h(x, z) - .04, z, .7 + .6 * rnd(i, 3), i]); } W.push([-.98, .35, -.55, .5, 1], [-.72, .35, -.75, .44, 4], [-1.3, .34, -.9, .6, 7], [-.5, .35, -1.5, .5, 8]); F.wood(root, 'leaf', W);
    B.V = { h, S, Z }; return B;
  };
  const PL = { faunagarden: garden, faunapond: pond, faunariver: river }, old = LAB.where; LAB.where = (name, span, ...a) => PL[name] ? (LAB.bright = true, PL[name](span)) : old(name, span, ...a);
})();

/* ===== models/living and non-living things ===== */
/* Lab 31001. Load after 'stuff', 'point', 'flora' and 'fauna', before 'touch'. The other labs of chapter 10 may reuse it (only additions, please).
   LAB.lv.make(root, name, size) → group. Everything looks to +x, is about 1 long or high and stands on y = 0. Two to ten draw calls, 500 to 5000 triangles.
     animals: catsleep (curled up; g.body breathes with g.breathe(0..1), g.ear[2], g.head) · catsit (g.head, g.tail) · puppy (g.leg[4], g.tail) · snail (g.horns(0..1) pulls in the feelers, g.shell) · sheep (g.head)
     things that seem alive: robot (robot dog; g.leg[4], g.head, g.eyes(colour), g.tail) · car (g.wheel[2], g.roll(distance)) · cloud · lamp (lantern; g.fire(height, lean))
     plants: seedpot (pot with a large bean seed; g.grow(0..1) sprouts, g.pods(0..1) old plant with pods) · bean (young plant; children[0] is the pole, g.plant, g.leaf) · pumpkin · vine (creeper lying on the ground, goes with the pumpkin) · cotton (bush with bolls) · sapling
     still things: sand, papers (pile, g.count(n)), bricks (wall, g.rows(n)), stone, lota, chair, book, shirt, cap, planks, log, pulp, chips, thread, bolls, yarn, fleece, bar, hot, ore, blob, rock, bell, oilcan, battery, bowl, paste (bowl of blue colour), brush, eggs
   LAB.lv.plate(root, [x, y, z], w, h, px) → put(text, background, colour): one line that always fits · LAB.lv.coin(root, sign, r, colour) round sign with the picture of a sign of life (LAB.lv.SIGN) · LAB.lv.icon(c, sign, x, y, r, colour) the same picture on a canvas
   LAB.lv.board(root, [x, y, z], w) record of one thing: put({ name, marks: ['' | 'y' | 'n' | 'l'], on: index or -1, when: text, tag: '' | 'l' | 'n', ok: '' | 'yes' | 'no' }), at(0 | 1) = middle of its two buttons
   LAB.lv.wheel(root, [x, y, z], r) cart wheel with a handle, turn by g.rotor.rotation.z
   Places (ground y = 0, a step in front at z = B.Y.Z down to B.Y.Y0): 'lvdusk' village yard in the evening, 'lvday' the same yard by day, 'lvporch' veranda with a long table, table top y = 0 */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, rnd = LAB.rnd, N = LAB.fn, O3 = [0, 0, 0], mix = LAB.mix, { fbm } = LAB.noise, L = LAB.lv = {}, two = f => { f(1); f(-1); }, FT = 'system-ui,sans-serif';
  const geo = (k, f) => K.once('alive' + k, () => { const b = new N.Pen(); f(b); return b.done(); }), part = (g, k, f, pos = O3) => { const m = K.mesh(geo(k, f), N.skin(), pos); m.frustumCulled = false; g.add(m); return m; }, grp = (g, pos) => { const q = new T.Group(); q.position.set(...pos); g.add(q); return q; };
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, envMapIntensity: .35 }, o));
  const tabby = (x, y, z) => Math.sin(x * 30 + 2.2 * Math.sin(z * 9)) > .5 ? 0xb8641c : 0xe69a3c, W = 0xf8f2e6, BK = 0x17120e;
  const catHead = (b, open) => { b.ball([0, 0, 0], [.125, .118, .135], (x, y, z) => y > .03 && Math.sin(z * 60) > .45 ? 0xb8641c : 0xe69a3c, O3, 16, 12).ball([.095, -.035, 0], [.055, .045, .065], W, O3, 10, 8).dot([.147, -.014, 0], .015, 0xd86a70); two(k => { if (open) { b.dot([.1, .03, k * .055], .027, 0xa8c83a).dot([.121, .031, k * .058], .015, BK); } else b.add(new T.TorusGeometry(.026, .0062, 5, 9, Math.PI).rotateY(HP), BK, [.118, .03, k * .054], [Math.PI, 0, 0]); for (const a of [-.2, .05, .3]) b.limb([.12, -.035, k * .04], [.1, -.035 + a * .1, k * .17], .0026, .0014, 0xfffaf0, 4); }); };
  const catEar = b => b.add(new T.ConeGeometry(.055, .11, 4).scale(.5, 1, 1), 0xd8842c, [0, .045, 0]).add(new T.ConeGeometry(.034, .075, 4).scale(.5, 1, 1), 0xf0b0a0, [.014, .038, 0]);
  const leafP = [[0, 0], [.16, .2], [.26, .46], [.2, .74], [0, 1], [-.2, .74], [-.26, .46], [-.16, .2]], leaf = (b, p, s, rot, c = 0x58a838) => { b.flat(leafP, .012, c, p, rot, s); return b; };
  const fluff = (b, n, r, col, y = .2, sz = .1, flat = .7) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / n), h = Math.sqrt(Math.max(0, 1 - q * q * .9)); b.ball([r * q * Math.cos(a), y * h + sz * .4, r * q * Math.sin(a) * flat], sz * (.85 + .3 * rnd(i, 3)), typeof col === 'function' ? col(i) : col, O3, 8, 6); } return b; };
  const heap = (b, c, d, h = .5) => { const g = new T.ConeGeometry(.5, h, 26, 7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) / h + .5, z = p.getZ(i), r = Math.hypot(x, z); if (y > .02 && y < .98) { const k = 1 + .18 * (fbm(x * 9 + 3, z * 9) - .45) + .16 * Math.sin(Math.PI * y); p.setX(i, x * k); p.setZ(i, z * k); } p.setY(i, (y > .98 ? .93 : y) * h * (r < .02 ? .96 : 1)); } g.computeVertexNormals(); b.add(g, (x, y, z) => fbm(x * 22, z * 22 + y * 9) > .5 ? c : d); return b; };
  const X = L.X = {
    catsleep(g) {
      g.body = part(g, 'catbody', b => { b.ball([0, .16, 0], [.36, .165, .25], tabby, [0, .1, 0], 22, 14).ball([-.2, .15, .09], [.17, .145, .15], tabby, O3, 14, 10); });
      part(g, 'catlow', b => { b.tube([[-.33, .1, 0], [-.36, .06, .16], [-.2, .05, .29], [.02, .05, .33], [.16, .05, .31]], .042, tabby, 20, 8).ball([.17, .05, .31], [.05, .043, .043], W, O3, 9, 7); b.ball([.3, .04, .17], [.08, .04, .045], W, O3, 9, 7).ball([.24, .04, .23], [.08, .04, .045], W, O3, 9, 7); });
      g.head = grp(g, [.22, .15, .14]); g.head.rotation.set(0, -.95, -.1); part(g.head, 'catheadz', b => catHead(b, false)); g.ear = [1, -1].map(k => { const e = part(g.head, 'catear', catEar, [-.01, .085, k * .075]); e.rotation.set(k * .35, 0, .1); return e; });
      g.breathe = u => { g.body.scale.set(1 + .015 * u, 1 + .13 * u, 1 + .05 * u); };
    },
    catsit(g) {
      part(g, 'catsit', b => { b.ball([-.05, .27, 0], [.17, .27, .155], tabby, [0, 0, -.2], 18, 14).ball([.06, .32, 0], [.095, .2, .1], W, [0, 0, -.1], 12, 10); two(k => { b.ball([-.1, .12, k * .11], [.15, .12, .075], tabby, O3, 12, 9).limb([.08, .3, k * .065], [.12, .05, k * .065], .045, .034, 0xe69a3c, 8).ball([.145, .03, k * .065], [.055, .032, .036], W, O3, 9, 6).ball([.02, .03, k * .14], [.075, .032, .036], W, O3, 9, 6); }); });
      g.head = grp(g, [.07, .6, 0]); part(g.head, 'catheado', b => catHead(b, true)); g.ear = [1, -1].map(k => { const e = part(g.head, 'catear', catEar, [-.01, .085, k * .075]); e.rotation.set(k * .35, 0, .1); return e; });
      g.tail = grp(g, [-.2, .07, 0]); part(g.tail, 'cattail', b => b.tube([[0, 0, 0], [-.16, .02, .03], [-.27, .12, .05], [-.25, .27, .05], [-.31, .37, .04]], .036, tabby, 18, 8).ball([-.31, .375, .04], [.036, .045, .036], W, O3, 8, 6));
    },
    puppy(g) {
      const c = 0xd6a460, d = 0x8a5628; part(g, 'puppy', b => {
        b.ball([-.02, .36, 0], [.27, .15, .145], c, O3, 16, 12).ball([.16, .38, 0], [.14, .15, .135], c, O3, 14, 10).ball([-.05, .29, 0], [.2, .08, .1], W, O3, 12, 8).limb([.2, .42, 0], [.28, .55, 0], .095, .09, c, 10);
        b.ball([.33, .63, 0], [.15, .14, .14], c, O3, 16, 12).ball([.455, .58, 0], [.085, .06, .07], W, O3, 12, 9).dot([.53, .6, 0], .026, BK).ball([.46, .535, 0], [.04, .012, .026], 0xd8606a, O3, 7, 5); two(k => { b.ball([.28, .62, k * .135], [.055, .105, .03], d, [k * .2, 0, .15], 10, 8).dot([.43, .665, k * .064], .025, BK).dot([.449, .674, k * .068], .008, 0xffffff); }); b.add(new T.TorusGeometry(.097, .016, 6, 18).rotateX(HP), 0xd8342e, [.235, .475, 0], [0, 0, -.55]); });
      g.leg = [[.17, 1], [.17, -1], [-.2, 1], [-.2, -1]].map(([x, k]) => part(g, 'pupleg', b => b.limb([0, 0, 0], [.01, -.25, 0], .05, .036, c, 8).ball([.025, -.285, 0], [.055, .034, .042], W, O3, 9, 6), [x, .32, k * .085]));
      g.tail = part(g, 'puptail', b => b.tube([[0, 0, 0], [-.08, .07, 0], [-.1, .17, 0], [-.05, .23, 0]], .027, c, 10, 7).dot([-.05, .235, 0], .029, W), [-.27, .42, 0]);
    },
    sheep(g) {
      part(g, 'sheep', b => { b.ball([-.05, .47, 0], [.3, .19, .18], 0xf2ead8, O3, 14, 10); for (let i = 0; i < 40; i++) { const y = 1 - 2 * (i + .5) / 40, r = Math.sqrt(1 - y * y), a = i * 2.4; b.ball([-.05 + .31 * r * Math.cos(a), .47 + .19 * y, .18 * r * Math.sin(a)], .068, i % 3 ? 0xf8f2e4 : 0xe6dcc6, O3, 7, 5); } two(k => { for (const x of [.14, -.24]) b.limb([x, .34, k * .09], [x, .03, k * .09], .035, .026, 0x4a3a30, 7); }); });
      g.head = part(g, 'sheephead', b => { b.ball([.06, 0, 0], [.13, .085, .075], 0x4a3a30, [0, 0, -.35], 12, 9).ball([-.03, .07, 0], [.08, .055, .075], 0xf8f2e4, O3, 9, 7); b.eye(.07, .04, .066, .016); two(k => b.ball([-.02, .03, k * .11], [.03, .022, .055], 0x4a3a30, [k * .3, 0, 0], 8, 6)); }, [.3, .62, 0]);
    },
    snail(g) {
      const c = 0xc8a06a; part(g, 'snailfoot', b => b.hull([[-.5, .02, .012, .03], [-.38, .035, .035, .08], [-.1, .06, .06, .11], [.15, .07, .07, .11], [.3, .1, .085, .09], [.4, .15, .08, .075], [.46, .18, .05, .05], [.48, .185, .004, .004]], (x, y) => y < .03 ? 0xe2c898 : c, 14));
      g.shell = grp(g, [-.06, .1, 0]); part(g.shell, 'snailshell', b => { for (let i = 0; i < 30; i++) { const u = i / 29, a = -1.1 + u * 11.5, r = .205 * (1 - .92 * u), q = .13 * (1 - .62 * u); b.ball([r * Math.cos(a), .2 + r * Math.sin(a), 0], [q, q, .135 * (1 - .28 * u) + .035 * u], i % 3 === 1 ? 0x7a3f1c : i % 3 ? 0xb9713a : 0xd89a58, [0, 0, a], 10, 8); } });
      const h = grp(g, [.42, .2, 0]); part(h, 'snailhorn', b => two(k => { b.limb([0, 0, k * .03], [.1, .17, k * .075], .013, .01, c, 6).dot([.1, .175, k * .075], .02, 0x2a1c14).limb([.03, -.03, k * .025], [.11, -.01, k * .05], .01, .008, c, 5); })); g.horns = u => { const v = 1 - .84 * u; h.scale.set(v, v, 1); };
    },
    robot(g) {
      const c = 0xd8dee6, d = 0x3a4656, o = 0xf07a28; part(g, 'robot', b => { b.add(K.rbox(.52, .22, .26, .05, 2), c, [0, .4, 0]).add(K.rbox(.3, .05, .2, .02, 1), o, [-.02, .52, 0]).add(K.rbox(.06, .15, .28, .02, 1), d, [.1, .4, 0]); b.limb([.24, .45, 0], [.32, .56, 0], .045, .045, d, 8); for (const x of [-.2, -.12]) b.add(K.cyl(.02, .02, .27, 10).rotateX(HP), d, [x, .42, 0]); });
      g.head = grp(g, [.34, .6, 0]); part(g.head, 'robothead', b => { b.add(K.rbox(.26, .22, .24, .045, 2), c, [.03, .03, 0]).add(K.rbox(.03, .13, .2, .012, 1), 0x0e1a26, [.16, .05, 0]).add(K.rbox(.1, .07, .13, .02, 1), d, [.18, -.06, 0]); two(k => b.add(K.rbox(.07, .14, .03, .012, 1), o, [-.02, .12, k * .135], [k * -.25, 0, 0])); b.limb([0, .14, 0], [0, .24, 0], .008, .008, d, 5).dot([0, .25, 0], .024, 0xe0302a); });
      const em = new T.MeshBasicMaterial({ color: 0x46d8ff }); two(k => { const e = K.mesh(new T.SphereGeometry(.027, 10, 8), em, [.172, .055, k * .052], null, false); g.head.add(e); }); g.eyes = h => em.color.setHex(h);
      g.leg = [[.2, 1], [.2, -1], [-.2, 1], [-.2, -1]].map(([x, k]) => part(g, 'robotleg', b => b.add(K.cyl(.045, .045, .05, 12).rotateX(HP), o).add(K.rbox(.07, .26, .055, .02, 1), c, [0, -.13, 0]).add(K.rbox(.12, .05, .08, .02, 1), d, [.02, -.275, 0]), [x, .3, k * .15])); g.tail = part(g, 'robottail', b => b.limb([0, 0, 0], [-.14, .15, 0], .014, .012, d, 6).dot([-.14, .155, 0], .026, o), [-.26, .48, 0]);
    },
    car(g) {
      const c = 0xd8322c, gl = 0x9cc8de; part(g, 'car', b => { b.add(K.rbox(1, .2, .46, .07, 2), c, [0, .2, 0]).add(K.rbox(.56, .2, .41, .075, 2), gl, [-.05, .36, 0]).add(K.rbox(.48, .03, .38, .014, 1), c, [-.05, .455, 0]); for (const x of [-.3, -.05, .2]) b.add(K.box(.03, .17, .415), c, [x, .36, 0], [0, 0, x > .1 ? .35 : x < -.2 ? -.25 : 0]); two(k => { b.ball([.48, .22, k * .16], [.03, .04, .05], 0xfff6d0, O3, 9, 7).ball([-.485, .22, k * .17], [.025, .035, .04], 0x8a1410, O3, 8, 6).add(K.rbox(.09, .016, .012, .005, 1), 0xf4f4f0, [.0, .25, k * .232]); }); b.add(K.rbox(.05, .05, .44, .015, 1), 0x30363c, [.48, .12, 0]).add(K.rbox(.05, .05, .44, .015, 1), 0x30363c, [-.48, .12, 0]); });
      g.wheel = [.3, -.3].map(x => part(g, 'carwheel', b => b.add(K.cyl(.1, .1, .47, 18).rotateX(HP), 0x1c2026).add(K.cyl(.055, .055, .48, 6).rotateX(HP), 0xd0d6dc), [x, .1, 0])); g.roll = s => g.wheel.forEach(w => { w.rotation.z = -s / .1; });
    },
    cloud(g) { const m = K.once('aliveCloudM', () => std(0xffffff, { roughness: 1, emissive: 0xffe6da, emissiveIntensity: .38 })); g.add(K.mesh(K.once('aliveCloud', () => { const b = new N.Pen(); for (const [x, y, z, r] of [[0, .22, 0, .2], [.2, .18, .03, .16], [-.21, .17, .02, .165], [.36, .12, 0, .11], [-.37, .11, 0, .115], [.09, .33, -.02, .14], [-.1, .32, .02, .13], [0, .12, .08, .15], [.2, .1, .06, .12], [-.2, .1, .06, .12]]) b.ball([x, y, z], [r, r * .92, r * .8], 0xffffff, O3, 14, 10); return b.done(); }), m, null, null, false)); },
    lamp(g) {
      part(g, 'lamp', b => { const c = 0xb8862e, d = 0x6a4a1a; b.add(K.lathe([[0, 0], [.2, 0], [.22, .03], [.22, .15], [.17, .2], [.1, .23], [0, .23]], 22), c).add(K.cyl(.12, .14, .03, 18), d, [0, .24, 0]).add(K.lathe([[0, .9], [.05, .9], [.07, .8], [.15, .74], [.14, .71], [0, .71]], 20), c).add(K.cyl(.02, .02, .09, 8).rotateZ(HP), d, [.15, .22, 0]).add(K.cyl(.03, .03, .012, 10).rotateZ(HP), d, [.2, .22, 0]); two(k => b.tube([[k * .2, .1, 0], [k * .25, .3, 0], [k * .25, .6, 0], [k * .13, .76, 0]], .014, d, 12, 6)); b.tube([[-.1, .86, 0], [-.13, 1.02, 0], [0, 1.09, 0], [.13, 1.02, 0], [.1, .86, 0]], .012, d, 14, 6).add(K.cyl(.02, .02, .05, 8), 0xe8e0d0, [0, .27, 0]); });
      const f = grp(g, [0, .29, 0]), A = K.once('aliveFlameA', () => new T.MeshBasicMaterial({ color: new T.Color(0xff9a20).multiplyScalar(1.5) })), B = K.once('aliveFlameB', () => new T.MeshBasicMaterial({ color: new T.Color(0xfff0a0).multiplyScalar(1.5) })); f.add(new T.Mesh(K.once('aliveFl1', () => K.lathe([[0, 0], [.05, .05], [.058, .1], [.03, .2], [0, .28]], 14)), A), new T.Mesh(K.once('aliveFl2', () => K.lathe([[0, .02], [.03, .055], [.034, .09], [.015, .14], [0, .18]], 12).translate(0, 0, .03)), B));
      const gm = K.mesh(K.once('aliveChim', () => K.lathe([[.11, .25], [.16, .36], [.165, .5], [.13, .68], [.11, .72]], 22)), M.glass(0xe8f6ff, .2), null, null, false); gm.renderOrder = 6; g.add(gm); g.fire = (h = 1, lean = 0) => { f.visible = h > .02; f.scale.set(.75 + .25 * h, h, .75 + .25 * h); f.rotation.z = lean; };
    },
    seedpot(g) {
      part(g, 'seedpot', b => { b.add(K.lathe([[0, 0], [.27, 0], [.36, .4], [.4, .4], [.4, .5], [.34, .5], [.33, .43], [0, .43]], 26), (x, y) => y > .425 && Math.hypot(x, 0) < .335 && y < .435 ? 0x3a2416 : 0xc8693a).add(new T.CircleGeometry(.335, 26).rotateX(-HP), 0x3a2416, [0, .437, 0]); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .31 * Math.sqrt(i / 26); b.ball([r * Math.cos(a), .437, r * Math.sin(a)], [.035, .016, .03], i % 2 ? 0x4c3220 : 0x2c1a10, O3, 6, 4); } });
      g.seed = part(g, 'seedbean', b => b.ball([0, 0, 0], [.15, .085, .1], 0xf4e6c4, O3, 16, 12).ball([.03, 0, .04], [.1, .07, .085], 0xf4e6c4, O3, 12, 9).ball([0, .008, .122], [.03, .018, .01], 0x6a3a20, O3, 8, 6), [0, .5, .05]);
      g.sprout = grp(g, [0, .47, 0]); part(g.sprout, 'beansprout', b => { b.tube([[0, 0, 0], [.02, .2, 0], [-.01, .42, 0]], .022, 0x8cc456, 10, 7); leaf(b, [0, .42, 0], .34, [.3, 0, -1.0], 0x58a838); leaf(b, [0, .42, 0], .34, [.3, 0, 1.0], 0x66b844); leaf(b, [0, .42, .01], .2, [.5, 0, .1], 0x86cc5a); }); g.root = part(g, 'beanroot', b => b.tube([[0, .02, 0], [.05, -.02, .05], [.1, -.05, .1]], .018, 0xf6eed8, 8, 6), [.06, .47, .1]);
      g.old = grp(g, [0, .43, 0]); part(g.old, 'beanpods', b => beanPlant(b, true)); g.old.visible = false;
      g.grow = u => { const v = Math.max(0, (u - .25) / .75); g.sprout.visible = v > .01 && !g.old.visible; g.sprout.scale.setScalar(Math.max(.01, v)); g.root.visible = u > .02 && !g.old.visible; g.root.scale.setScalar(Math.min(1, u * 3) || .01); g.seed.visible = !g.old.visible && u < .97; g.seed.scale.setScalar(1 - .35 * v); g.seed.position.y = .5 - .02 * v; };
      g.pods = u => { g.old.visible = u > .05; g.old.scale.setScalar(Math.max(.01, u)); if (g.old.visible) { g.sprout.visible = g.root.visible = g.seed.visible = false; } }; g.grow(0);
    },
    bean(g) { part(g, 'beanpole', b => b.limb([0, 0, -.03], [0, 1.1, -.03], .016, .013, 0xb88a50, 6)); g.plant = grp(g, O3); part(g.plant, 'beanyoung', b => beanPlant(b, false)); g.leaf = part(g, 'beanleaf', b => { leaf(b, O3, 1, O3, 0x62b43e); b.limb([0, .02, .008], [0, .95, .008], .012, .005, 0xa8d878, 5); for (const y of [.25, .45, .65]) two(k => b.limb([0, y, .008], [k * .17, y + .12, .008], .007, .003, 0xa8d878, 4)); }); },
    pumpkin(g) { part(g, 'pumpkin', b => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.ball([.22 * Math.cos(a), .34, .22 * Math.sin(a)], [.28, .33, .17], i % 2 ? 0xf08a24 : 0xe67a1a, [0, -a, 0], 12, 10); } b.limb([0, .62, 0], [.05, .78, 0], .05, .035, 0x6a8a34, 7); }); },
    vine(g) { part(g, 'vine', b => { b.tube([[-.9, .03, -.2], [-.5, .06, -.35], [0, .04, -.28], [.5, .06, -.35], [.85, .03, -.15]], .022, 0x5a8a30, 22, 6); for (const [x, z, s, r] of [[-.75, -.22, .36, .4], [-.45, -.4, .42, -.3], [.1, -.42, .4, .2], [.5, -.4, .44, -.2], [.8, -.16, .34, .5]]) { b.limb([x, .04, z], [x, .22, z], .016, .014, 0x6a9a3a, 5); leaf(b, [x, .2, z], s, [-.75, r, 0], 0x4f9a34); leaf(b, [x, .2, z], s * .8, [-.95, r + .9, 0], 0x5aa83c); leaf(b, [x, .2, z], s * .8, [-.95, r - .9, 0], 0x489030); } b.cone([-.2, .1, -.3], [0, 1, .5], .09, .12, 0xf6c020, 8); }); },
    cotton(g) { part(g, 'cotton', b => { b.limb([0, 0, 0], [0, .78, 0], .026, .014, 0x7a5a34, 7); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = .2 + .065 * i, r = .3 - .018 * i, e = [r * Math.cos(a), y + .13, r * Math.sin(a) * .8]; b.limb([0, y, 0], e, .012, .008, 0x7a5a34, 5); for (let k = 0; k < 4; k++) { const q = k * HP + .5; b.ball([e[0] + .036 * Math.cos(q), e[1] + .03, e[2] + .036 * Math.sin(q)], .05, k % 2 ? 0xffffff : 0xf0ece2, O3, 7, 5); } leaf(b, [e[0] * .6, y + .05, e[2] * .6], .22, [-.5, a, .4 * (i % 2 ? 1 : -1)], i % 2 ? 0x4a9038 : 0x5aa444); } }); },
    sapling(g) { part(g, 'sapling', b => { b.limb([0, 0, 0], [.02, .6, 0], .02, .012, 0x7a5a34, 6); for (let i = 0; i < 7; i++) { const a = i * 2.4; leaf(b, [.01, .3 + .05 * i, 0], .3, [.3 * Math.sin(a), a, 1.1 - .1 * i], i % 2 ? 0x58a838 : 0x6cbc48); } }); },
    sand(g) { part(g, 'sand', b => heap(b, 0xf0cc8a, 0xdcb06a)); },
    papers(g) { const n = 32, m = new T.InstancedMesh(K.once('alivePaper', () => K.rbox(1, .034, .7, .008, 1)), std(0xffffff, { roughness: .95 }), n), o = new T.Object3D(), c = new T.Color(); for (let i = 0; i < n; i++) { o.position.set(.03 * (rnd(i, 1) - .5), .018 + i * .0362, .03 * (rnd(i, 2) - .5)); o.rotation.y = .12 * (rnd(i, 3) - .5); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHex([0xf4f0e4, 0xd6d2c6, 0xe8dcc0][i % 3])); } m.castShadow = true; m.frustumCulled = false; g.add(m); const top = K.mesh(new T.PlaneGeometry(.96, .66).rotateX(-HP), std(0xffffff, { map: K.canvasTex(256, 176, (q, w, h) => { q.fillStyle = '#f4f0e4'; q.fillRect(0, 0, w, h); q.fillStyle = '#26221e'; q.font = `800 30px ${FT}`; q.fillText('NEWS', 12, 34); for (let i = 0; i < 10; i++) { q.fillRect(12, 48 + i * 12, 100, 4); if (i > 4) q.fillRect(130, 48 + i * 12, 110, 4); } q.fillStyle = '#8a9aa8'; q.fillRect(130, 20, 110, 76); }) }), null, null, false); g.add(top); g.count = k => { m.count = k; top.position.y = k * .0362 + .001; }; g.count(4); },
    bricks(g) { const R = 7, P = []; for (let r = 0; r < R; r++) for (let i = 0; i < 4; i++) P.push([-.375 + i * .25 + (r % 2 ? .0 : 0), .07 + r * .14, r]); const m = new T.InstancedMesh(K.once('aliveBrick', () => K.rbox(.236, .125, .24, .012, 1)), std(0xffffff, { roughness: .95 }), P.length), o = new T.Object3D(), c = new T.Color(); P.forEach(([x, y, r], i) => { o.position.set(x + (r % 2 ? .06 : -.06), y, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHex([0xb8482c, 0xa83e26, 0xc65634][(i * 7) % 3])); }); m.castShadow = true; m.frustumCulled = false; g.add(m); g.rows = k => { m.count = 4 * k; }; g.rows(2); },
    stone(g) { part(g, 'stone', b => b.add(N.thingGeo('stone'), 0x9aa0a4, [0, -.05, 0], O3, 1.25)); },
    lota(g) { part(g, 'lota', b => b.add(K.lathe([[0, 0], [.16, 0], [.17, .04], [.3, .16], [.36, .34], [.3, .52], [.19, .6], [.18, .68], [.27, .76], [.25, .78], [.15, .7], [0, .66]], 30), (x, y) => y > .3 && y < .34 ? 0x9a6a1c : 0xd8a838)); },
    chair(g) { const c = 0xb87838, d = 0x95602a; part(g, 'chair', b => { b.add(K.rbox(.5, .05, .46, .012, 1), c, [0, .45, 0]); two(k => { b.add(K.rbox(.05, 1, .05, .01, 1), d, [-.22, .5, k * .2]).add(K.rbox(.05, .44, .05, .01, 1), d, [.22, .22, k * .2]).add(K.rbox(.42, .03, .03, .006, 1), c, [0, .2, k * .2]); }); for (const y of [.66, .8, .94]) b.add(K.rbox(.03, .075, .4, .008, 1), c, [-.22, y, 0]); }); },
    book(g) { part(g, 'book', b => { b.add(K.rbox(.72, .016, .94, .006, 1), 0x2468b8, [0, .01, 0]).add(K.rbox(.69, .09, .9, .006, 1), 0xf8f4e6, [.005, .06, 0]).add(K.rbox(.72, .016, .94, .006, 1), 0x2468b8, [0, .112, 0]).add(K.rbox(.03, .11, .94, .008, 1), 0xd8a020, [-.36, .06, 0]).add(K.box(.42, .003, .24), 0xffffff, [.02, .122, -.1]); for (const z of [-.16, -.1, -.04]) b.add(K.box(.32, .002, .016), 0x3a4a5a, [.02, .1245, z]); }); },
    shirt(g) { part(g, 'shirt', b => { const P = [[-.3, 0], [.3, 0], [.29, .62], [.48, .46], [.6, .62], [.34, .94], [.14, 1], [0, .9], [-.14, 1], [-.34, .94], [-.6, .62], [-.48, .46], [-.29, .62]]; b.flat(P, .09, (x, y) => Math.abs(x) < .012 ? 0xe8eef4 : 0x48a0d8, [0, 0, 0]); for (const y of [.15, .33, .51, .69]) b.dot([0, y, .05], .018, 0xffffff); b.flat([[-.16, .97], [0, .8], [.16, .97], [.1, 1.02], [0, .92], [-.1, 1.02]], .11, 0xf0f6fa); }); },
    cap(g) { part(g, 'cap', b => { b.add(K.lathe([[.4, 0], [.42, .16], [.41, .2]], 26), 0xf4ead4).add(K.lathe([[.4, .18], [.38, .4], [.26, .58], [0, .66]], 26), (x, y) => y > .32 && y < .42 ? 0xf4ead4 : 0xc8384a); fluff(b, 12, .1, 0xf4ead4, .1, .05); for (let i = 0; i < 12; i++) b.dot([.085 * Math.cos(i * 2.4) * (i % 3), .7 + .03 * (i % 4), .085 * Math.sin(i * 2.4) * (i % 3)], .05, 0xfaf4e4); }); },
    planks(g) { part(g, 'planks', b => { for (const [x, y, z, a] of [[0, .04, .12, 0], [0, .04, -.12, 0], [0, .11, 0, .12], [.02, .18, .05, -.1]]) b.add(K.rbox(1, .06, .22, .008, 1), (u, v, w) => Math.sin(w * 90 + u * 3) > .5 ? 0xc08a4c : 0xd8a868, [x, y, z], [0, a, 0]); }); },
    log(g) { part(g, 'log', b => { for (const [z, y] of [[-.15, .14], [.15, .14], [0, .38]]) { b.add(new T.CylinderGeometry(.14, .145, .96, 14).rotateZ(HP), (x, v) => Math.sin(x * 40 + v * 30) > .3 ? 0x5e4028 : 0x74502f, [0, y, z]); two(k => { b.add(new T.CylinderGeometry(.13, .13, .01, 14).rotateZ(HP), 0xdcb078, [k * .482, y, z]).add(new T.CylinderGeometry(.075, .075, .012, 12).rotateZ(HP), 0xb98848, [k * .483, y, z]).add(new T.CylinderGeometry(.06, .06, .014, 12).rotateZ(HP), 0xdcb078, [k * .484, y, z]); }); } }); },
    pulp(g) { part(g, 'pulp', b => { b.add(K.lathe([[0, 0], [.34, 0], [.46, .26], [.49, .28], [.45, .29], [.42, .22], [0, .22]], 26), 0x3f7f9a); fluff(b, 26, .36, i => i % 3 ? 0xeee6d2 : 0xdcd2ba, .04, .09, 1); for (let i = 0; i < 12; i++) b.ball([.3 * Math.cos(i * 2.4) * Math.sqrt(i / 12), .25, .3 * Math.sin(i * 2.4) * Math.sqrt(i / 12)], [.1, .05, .08], 0xf2ead8, O3, 8, 6); }); },
    chips(g) { part(g, 'chips', b => { heap(b, 0xd8a868, 0xb8844a, .4); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = .46 * Math.sqrt((i + .5) / 46); b.add(K.box(.12, .018, .06), i % 3 ? 0xe2b87a : 0xc08a4c, [r * Math.cos(a), .4 * (1 - r * 1.75) + .03, r * Math.sin(a)], [rnd(i, 1) * 2 - 1, i, rnd(i, 2) * 2 - 1]); } }); },
    thread(g) { part(g, 'thread', b => { for (const [x, z, c] of [[-.22, .06, 0xf8f4ea], [.22, .06, 0x48a0d8], [0, -.16, 0xf8f4ea]]) { b.add(K.cyl(.13, .13, .04, 16), 0xb88a50, [x, .02, z]).add(K.cyl(.08, .08, .5, 14), c, [x, .28, z]).add(K.cyl(.12, .12, .04, 16), 0xb88a50, [x, .55, z]); for (let i = 0; i < 9; i++) b.add(new T.TorusGeometry(.09, .024, 5, 16).rotateX(HP), i % 2 ? c : mix(c, 0x8090a0, .18), [x, .08 + i * .053, z]); } }); },
    bolls(g) { part(g, 'bolls', b => { b.add(K.lathe([[0, 0], [.34, 0], [.44, .22], [.46, .24], [.42, .24], [0, .14]], 22), (x, y, z) => Math.sin(Math.atan2(z, x) * 24) * Math.sin(y * 70) > 0 ? 0xb98848 : 0x95682f); fluff(b, 30, .36, i => i % 4 ? 0xffffff : 0xefeae0, .22, .11, 1); }); },
    yarn(g) { part(g, 'yarn', b => { for (const [x, y, z, r, c] of [[-.2, .25, 0, .25, 0xc8384a], [.28, .2, .06, .2, 0xf4ead4]]) { b.ball([x, y, z], r * .95, c, O3, 14, 10); for (let i = 0; i < 9; i++) b.add(new T.TorusGeometry(r * .955, .016, 5, 24), i % 2 ? mix(c, 0x401018, .25) : mix(c, 0xffffff, .2), [x, y, z], [i * .7, i * 1.1, 0]); } b.tube([[-.1, .03, .2], [.05, .015, .3], [.2, .015, .26], [.4, .015, .32]], .014, 0xc8384a, 14, 5); }); },
    fleece(g) { part(g, 'fleece', b => fluff(b, 44, .42, i => i % 3 ? 0xf8f2e4 : 0xe2d6bc, .24, .1, .8)); },
    bar(g) { part(g, 'bar', b => { for (const [x, y, z] of [[0, .06, -.14], [0, .06, .14], [0, .18, 0]]) b.add(K.rbox(.96, .1, .2, .014, 1), (u, v) => v > y + .03 ? 0xdce4ea : 0x9aa6b0, [x, y, z]); }); },
    hot(g) { part(g, 'hotpot', b => b.add(K.lathe([[0, 0], [.26, 0], [.36, .4], [.4, .46], [.33, .46], [.3, .38], [0, .36]], 24), 0x4a4642)); g.add(K.mesh(new T.CircleGeometry(.325, 24).rotateX(-HP), M.glow(0xff7a18, 1.5), [0, .415, 0], null, false)); },
    ore(g) { part(g, 'ore', b => { for (const [x, z, s, y] of [[-.2, .05, .34, 0], [.2, .08, .3, 0], [.02, -.14, .36, .04], [0, .06, .26, .2]]) b.add(N.thingGeo('stone'), (u, v, w) => fbm(u * 9 + 2, w * 9 + v * 7) > .5 ? 0x9a4a30 : 0x6a3026, [x, y, z], [0, x * 9, 0], s * 2); }); },
    blob(g) { g.add(K.mesh(K.once('aliveBlob', () => new T.SphereGeometry(.2, 18, 14).scale(1, 1.2, 1)), M.glow(0xff8a28, 1.3), [0, .36, 0], [0, 0, .3], false)); part(g, 'blobpipe', b => b.limb([-.05, .56, 0], [-.42, .98, 0], .026, .026, 0x6a7680, 8).add(K.rbox(.7, .06, .4, .012, 1), 0x5a4a40, [.05, .03, 0]).add(K.cyl(.1, .14, .1, 14), 0x8a7a70, [0, .1, 0])); },
    rock(g) { part(g, 'rock', b => b.add(N.thingGeo('stone'), (x, y, z) => Math.sin(y * 34 + 2 * fbm(x * 4, z * 4)) > .1 ? 0xd8b078 : 0xc09058, [0, -.06, 0], O3, [1.35, 1.35, 1.35])); },
    bell(g) { part(g, 'bell', b => b.add(K.lathe([[0, .46], [.08, .45], [.14, .36], [.17, .16], [.26, .04], [.25, .02], [.15, .12], [0, .4]], 22), 0xe0aa30).dot([0, .05, 0], .05, 0x8a6418).limb([0, .46, 0], [0, .86, 0], .05, .038, 0x7a3a20, 8)); },
    oilcan(g) { part(g, 'oilcan', b => b.add(K.rbox(.46, .62, .3, .05, 1), 0xd03a2a, [0, .33, 0]).add(K.rbox(.3, .06, .1, .02, 1), 0xa82a1c, [-.03, .74, 0]).add(K.rbox(.05, .12, .1, .015, 1), 0xa82a1c, [-.16, .69, 0]).add(K.rbox(.05, .12, .1, .015, 1), 0xa82a1c, [.1, .69, 0]).limb([.16, .64, 0], [.34, .86, 0], .04, .032, 0x2a2a2e, 8).add(K.rbox(.3, .2, .01, .004, 1), 0xf8e8c0, [0, .34, .152])); },
    battery(g) { part(g, 'battery', b => b.add(K.cyl(.2, .2, .66, 20), (x, y) => y > .5 ? 0xe89a20 : 0x26303a, [0, .33, 0]).add(K.cyl(.07, .07, .07, 12), 0xd0d6dc, [0, .69, 0]).add(K.box(.18, .04, .01), 0xffffff, [0, .58, .2]).add(K.box(.04, .18, .01), 0xffffff, [0, .58, .2])); },
    bowl(g) { part(g, 'bowl', b => b.add(K.lathe([[0, 0], [.3, 0], [.46, .22], [.48, .24], [.44, .24], [.3, .1], [0, .1]], 24), 0x3f8ac8).ball([0, .12, 0], [.37, .09, .37], 0xa86a34, O3, 14, 8)); },
    paste(g) { part(g, 'paste', b => b.add(K.lathe([[0, 0], [.3, 0], [.46, .26], [.48, .28], [.43, .28], [.34, .16], [0, .16]], 24), 0xc8693a).ball([0, .17, 0], [.39, .05, .39], 0x2a6ae0, O3, 16, 8)); },
    brush(g) { part(g, 'brush', b => b.limb([0, .2, 0], [.1, 1, 0], .035, .05, 0xd8a050, 8).limb([0, .12, 0], [0, .24, 0], .062, .05, 0xb8bec6, 10).cone([0, .16, 0], [0, -1, 0], .07, .16, 0x2a6ae0, 10)); },
    eggs(g) { part(g, 'eggs', b => { for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .3 * Math.sqrt(i / 17); b.ball([r * Math.cos(a), .08 + .1 * (1 - r * 2.4), r * Math.sin(a)], .1, i % 2 ? 0xfffdf4 : 0xf0ece0, O3, 9, 7); } }); }
  };
  function beanPlant(b, pods) { const at = u => [.09 * Math.sin(u * 7), u, .05 * Math.cos(u * 7)]; b.tube([0, .15, .3, .45, .6, .75, .9, 1].map(at), .017, 0x6aa83c, 30, 6); for (let i = 0; i < 9; i++) { const u = .16 + i * .1, p = at(u), k = i % 2 ? 1 : -1, q = [p[0] + k * .13, p[1] + .04, p[2] + .03]; b.limb(p, q, .009, .007, 0x7ab84a, 5); const s = .24 - .008 * i; for (const a of [-.95, 0, .95]) leaf(b, q, s * (a ? .85 : 1), [-.25, k * .25, -k * 1.25 + a], [0x4f9a34, 0x5cac3c, 0x479030][i % 3]); if (pods && i % 2 === 0) for (const e of [0, 1]) b.tube([[p[0] + e * .05, p[1], .07], [p[0] + e * .07 - .02, p[1] - .1, .12], [p[0] + e * .05 + .02, p[1] - .2, .1]], .021, e ? 0xe0c470 : 0xc8d870, 8, 6); } }
  L.make = (root, name, size = .2, pos = O3, turn = 0) => { const g = new T.Group(); X[name](g); g.scale.setScalar(size); g.position.set(...pos); g.rotation.y = turn; g.kind = name; root.add(g); return g; };
  /* ---------- signs, plates and boards ---------- */
  L.SIGN = ['moves', 'food', 'grows', 'air', 'reacts', 'young']; L.COL = { moves: '#2f7fd8', food: '#e0662a', grows: '#2f9a48', air: '#2a9db4', reacts: '#a8457e', young: '#8a5ac8' };
  L.icon = (c, k, x, y, r, col = '#fff') => {
    if (k === 'food' || k === 'air') return N.icon(c, k, x, y, r, col); c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = c.strokeStyle = col; c.lineWidth = .17; c.lineCap = c.lineJoin = 'round'; const ln = (...p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); };
    if (k === 'moves') { ln([-.75, 0], [.7, 0]); ln([.3, -.42], [.75, 0], [.3, .42]); ln([-.8, -.45], [-.25, -.45]); ln([-.8, .45], [-.25, .45]); }
    else if (k === 'grows') { const lf = (X, Y, s) => { ln([X, Y], [X, Y - s]); for (const d of [-1, 1]) { c.beginPath(); c.moveTo(X, Y - s); c.quadraticCurveTo(X + d * s * .15, Y - s * 1.6, X + d * s * .75, Y - s * 1.45); c.quadraticCurveTo(X + d * s * .65, Y - s * .9, X, Y - s); c.fill(); } }; lf(-.5, .72, .4); lf(.3, .72, .85); }
    else if (k === 'reacts') { c.beginPath(); c.moveTo(-.62, .42); c.quadraticCurveTo(-.42, .2, -.42, -.15); c.quadraticCurveTo(-.4, -.68, 0, -.7); c.quadraticCurveTo(.4, -.68, .42, -.15); c.quadraticCurveTo(.42, .2, .62, .42); c.closePath(); c.fill(); c.beginPath(); c.arc(0, .6, .16, 0, 7); c.fill(); ln([-.9, -.35], [-.72, -.72]); ln([.9, -.35], [.72, -.72]); }
    else if (k === 'young') { c.beginPath(); c.ellipse(-.28, .05, .42, .58, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(.52, .36, .22, .3, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(.62, -.3, .17, .23, 0, 0, 7); c.fill(); }
    else if (k === 'l') { c.beginPath(); c.moveTo(-.65, .65); c.bezierCurveTo(-.85, -.3, -.1, -.85, .8, -.75); c.bezierCurveTo(.85, .2, .3, .85, -.5, .5); c.closePath(); c.fill(); } else if (k === 'n') { c.beginPath(); c.moveTo(-.8, .5); c.lineTo(-.55, -.25); c.lineTo(-.05, -.6); c.lineTo(.5, -.35); c.lineTo(.82, .5); c.closePath(); c.fill(); } c.restore();
  };
  const fitText = (c, t, x, y, w, h, wt = 800) => { let f = h; c.font = `${wt} ${f}px ${FT}`; const m = c.measureText(t).width; if (m > w) { f *= w / m; c.font = `${wt} ${f}px ${FT}`; } c.fillText(t, x, y); };
  L.plate = (root, pos, w = .2, h = .05, px = 360) => { const s = K.screen(w, h, px); s.position.set(...pos); s.userData.board = undefined; root.add(s); s.put = (t, bg = '#0d2b45', fg = '#ffffff') => { s.visible = !!t; if (t) s.set([t, bg, fg].join(), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; fitText(c, t, W / 2, H * .54, W * .94, H * .84); }); }; return s; };
  L.coin = (root, k, r = .055, col = L.COL[k] || (k === 'l' ? '#1f8a48' : '#5a6672')) => { const g = new T.Group(), f = new T.Mesh(new T.CircleGeometry(r * .93, 36), new T.MeshBasicMaterial({ toneMapped: false, map: K.canvasTex(192, 192, (c, w) => { c.fillStyle = col; c.fillRect(0, 0, w, w); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, w / 2, w * .455, 0, 7); c.stroke(); L.icon(c, k, w / 2, w / 2, w * .29); }) })); f.position.z = .0095; g.add(K.mesh(K.cyl(r, r, .016, 36).rotateX(HP), M.satin(0xf0e4c8)), f); root.add(g); return g; };
  L.board = (root, pos, w = .62) => {
    const h = w * .52, s = K.screen(w, h, 1000), g = new T.Group(), SH = { y: '#1f9a48', n: '#c8402c', l: '#c8901c' }; s.userData.board = undefined; g.add(s, K.mesh(K.rbox(w + .03, h + .03, .018, .009), M.satin(0x7a4a28), [0, 0, -.0105])); g.position.set(...pos); root.add(g);
    g.at = i => [pos[0] + (i ? .245 : -.245) * w, pos[1] - h * .365, pos[2] + .004];
    g.put = o => s.set(JSON.stringify(o), (c, W, H) => {
      c.fillStyle = '#0d2b45'; c.fillRect(0, 0, W, H); c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.textAlign = 'right'; fitText(c, o.name, W * .965, H * .13, W * .5, H * .17); c.textAlign = 'left'; c.fillStyle = '#ffd98a'; if (o.when) fitText(c, o.when, W * .035, H * .13, W * .42, H * .13, 700); c.textAlign = 'center';
      L.SIGN.forEach((k, i) => { const x = W * (.095 + i * .162), y = H * .46, r = W * .066, v = o.marks[i], on = o.on === i; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = v ? SH[v] : on ? '#3a6a8c' : '#23465f'; c.fill(); c.lineWidth = on ? 9 : 5; c.strokeStyle = on ? '#ffe27a' : v ? '#ffffff' : '#7fa8c0'; c.stroke(); L.icon(c, k, x, y, r * .6, v || on ? '#fff' : '#9fc0d4'); if (v) { const X0 = x + r * .74, Y0 = y - r * .78, q = r * .44; c.beginPath(); c.arc(X0, Y0, q, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = c.fillStyle = SH[v]; c.lineWidth = 9; c.beginPath(); if (v === 'y') { c.moveTo(X0 - q * .5, Y0); c.lineTo(X0 - q * .1, Y0 + q * .42); c.lineTo(X0 + q * .55, Y0 - q * .42); c.stroke(); } else if (v === 'n') { c.moveTo(X0 - q * .42, Y0 - q * .42); c.lineTo(X0 + q * .42, Y0 + q * .42); c.moveTo(X0 + q * .42, Y0 - q * .42); c.lineTo(X0 - q * .42, Y0 + q * .42); c.stroke(); } else for (const d of [-.5, 0, .5]) { c.beginPath(); c.arc(X0 + d * q, Y0, q * .16, 0, 7); c.fill(); } } });
      [['l', 'living', '#1f8a48'], ['n', 'not living', '#5a6a78']].forEach(([k, t, col], i) => { const x = W * (i ? .745 : .255), y = H * .865, bw = W * .44, bh = H * .2, on = o.tag === k; c.fillStyle = on ? col : '#1a3c56'; c.fillRect(x - bw / 2, y - bh / 2, bw, bh); c.lineWidth = on ? 8 : 4; c.strokeStyle = on ? o.ok === 'no' ? '#ff6a50' : '#ffe27a' : '#8fb4c8'; c.strokeRect(x - bw / 2, y - bh / 2, bw, bh); c.fillStyle = on ? '#fff' : '#d4e4ee'; fitText(c, t, x, y + 2, bw * .9, bh * .72); });
    });
    return g;
  };
  L.wheel = (root, pos, r = .17) => {
    const g = new T.Group(), q = g.rotor = new T.Group(), b = new K.Batch(), w = M.satin(0x9a5c28), d = M.satin(0x6a3a18), m = M.satin(0x3a4046); b.add(new T.TorusGeometry(r, r * .1, 10, 44), w).add(new T.TorusGeometry(r * 1.07, r * .045, 8, 44), m).add(K.cyl(r * .2, r * .2, r * .3, 18).rotateX(HP), d).add(K.cyl(r * .09, r * .09, r * .36, 12).rotateX(HP), m); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.add(K.rbox(r * .09, r * .8, r * .1, .003, 1), w, [-Math.sin(a) * r * .56, Math.cos(a) * r * .56, 0], [0, 0, a]); } b.build(q);
    const k = new T.Group(); k.add(K.mesh(K.cyl(r * .1, r * .1, r * .5, 14).rotateX(HP), M.satin(0xd8342e), [0, 0, r * .28]), K.mesh(new T.SphereGeometry(r * .15, 14, 10), M.satin(0xf0b428), [0, 0, r * .55])); k.position.set(0, r, 0); q.add(k); g.add(q); for (const x of [-1, 1]) g.add(K.mesh(K.rbox(r * .16, pos[1] * 1.04, r * .16, .004, 1), d, [x * r * .34, -pos[1] * .5, -r * .36], [0, 0, x * .24])); g.position.set(...pos); root.add(g); g.r = r; return g;
  };
  /* ---------- places ---------- */
  const open = (span, o) => {
    const S = LAB.engine.stage(span), root = S.root, g = new T.Group(); root.add(g); const tex = K.canvasTex(1024, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h * .52); o.sky.forEach(([u, v]) => q.addColorStop(u, v)); c.fillStyle = q; c.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { const x = rnd(i, 1) * w, y = h * (.33 + .14 * rnd(i, 2)), s = 10 + 16 * rnd(i, 3); for (let k = 0; k < 9; k++) { const X0 = x + (rnd(i * 31 + k, 4) - .5) * s * 6, Y = y + (rnd(i * 31 + k, 5) - .5) * s * .5, r = s * (.4 + .6 * rnd(i * 31 + k, 6)), p = c.createRadialGradient(X0, Y, 0, X0, Y, r); p.addColorStop(0, o.cloud); p.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = p; c.fillRect(X0 - r, Y - r, 2 * r, 2 * r); } } });
    const d = new T.Mesh(new T.SphereGeometry(60, 32, 20), new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false })); d.renderOrder = -10; root.add(d); S.scene.fog = new T.Fog(o.fog, 7, 46); S.scene.background = new T.Color(o.fog); S.scene.traverse(e => { if (e.isHemisphereLight) { e.color.setHex(o.up); e.groundColor.setHex(o.down); e.intensity = o.hemi; } if (e.isDirectionalLight) { if (e.castShadow) { e.color.setHex(o.sun); e.intensity = o.key; } else e.intensity = .2; } });
    return { scene: S.scene, root, s0: { root }, g, b: new K.Batch(), S };
  };
  const DUSK = { sky: [[0, '#3c5c9c'], [.55, '#a888a8'], [.82, '#f2b078'], [1, '#ffd49a']], cloud: 'rgba(255,214,190,.16)', fog: 0xe8b890, up: 0xe8dcf4, down: 0x8a7058, hemi: .68, sun: 0xffd0a0, key: 1.15 }, DAY = { sky: [[0, '#3a8edc'], [.6, '#a4d2f0'], [1, '#d8ecf6']], cloud: 'rgba(255,255,255,.3)', fog: 0xc4def0, up: 0xd6eaff, down: 0x8a7a58, hemi: .66, sun: 0xfff0d4, key: 1.3 };
  const hut = (b, x, z, s, wall, roof) => { b.add(K.box(1.5 * s, .7 * s, 1 * s), M.matte(wall), [x, .35 * s, z]).add(new T.CylinderGeometry(.18 * s, 1.24 * s, .55 * s, 4).rotateY(Math.PI / 4), M.matte(roof), [x, .95 * s, z], O3, [1, 1, .8]).add(K.box(.3 * s, .48 * s, .02), M.matte(0x5a3a24), [x + .25 * s, .24 * s, z + .5 * s]).add(K.box(.26 * s, .22 * s, .02), M.matte(0x3a4a5a), [x - .36 * s, .4 * s, z + .5 * s]).add(K.box(1.5 * s, .08 * s, .01), M.matte(0xa84a30), [x, .05 * s, z + .505 * s]); };
  const yard = (span, o) => {
    const B = open(span, o), { root, b } = B, Z = .27, Y0 = -.2, lane = z => z < -.48 && z > -1.05, h = (x, z) => z < -5 ? (-z - 5) * .08 * fbm(x * .16, z * .16) : z < -1.2 ? .02 * (fbm(x * 2, z * 2) - .4) : 0; B.cam = { dir: [0, .13, 1] };
    const col = (x, z) => { const n = fbm(x * 7, z * 7); return z < -1.1 ? n > .5 ? 0x7ab044 : 0x689c3a : lane(z + .03 * n) ? n > .5 ? 0xb89468 : 0xaa8658 : n > .5 ? 0xd2a878 : 0xc69a68; };
    root.add(LAB.land(-2, 2, -1.3, Z, 100, 46, h, col), LAB.land(-14, 14, -24, -1.3, 60, 40, (x, z) => h(x, z) - .003, col), LAB.land(-4, 4, Z, 2.4, 30, 14, () => Y0, (x, z) => fbm(x * 7, z * 7) > .5 ? 0xb08a5c : 0xa27c50));
    /* step in front with a white pattern on red earth colour */
    const t = K.canvasTex(2048, 128, (c, w, H) => { c.fillStyle = '#8c5a44'; c.fillRect(0, 0, w, H); c.fillStyle = '#e8dcc4'; c.fillRect(0, 0, w, 9); c.strokeStyle = '#e8dcc4'; c.lineWidth = 4; for (let i = 0; i < 46; i++) { const x = (i + .5) * w / 46; c.beginPath(); c.arc(x, 9, 15, 0, Math.PI); c.stroke(); c.beginPath(); c.arc(x, 33, 3.4, 0, 7); c.fill(); } }), f = new T.Mesh(new T.PlaneGeometry(4, -Y0), std(0xffffff, { map: t, roughness: .95 })); f.position.set(0, Y0 / 2, Z + .001); f.receiveShadow = true; root.add(f);
    hut(b, -2.7, -5, 1.25, 0xe8d4ac, 0xa87a44); hut(b, 1.35, -5.6, 1.3, 0xe2c49a, 0x9a6c3a); const W = []; for (let i = 0; i < 24; i++) W.push([(rnd(i, 1) - .5) * 17, -.05, -6.6 - 5 * rnd(i, 2), .9 + .7 * rnd(i, 3), i]); W.push([-1.5, 0, -2.6, .8, 3], [1.9, 0, -2.8, .85, 5]); LAB.wood(root, 'leaf', W);
    B.Y = { Z, Y0, h }; return B;
  };
  const F0 = (name, P) => { const m = new T.InstancedMesh(LAB.fl.geo(name), LAB.fl.mat(), P.length), o = new T.Object3D(); P.forEach(([x, y, z, q, a], i) => { o.position.set(x, y, z); o.scale.setScalar(q); o.rotation.y = a; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const porch = span => {
    const B = open(span, Object.assign({}, DAY, { key: .95, hemi: .6 })), { root, b } = B, G = -.62; B.cam = { dir: [0, .42, 1] };
    for (let i = 0; i < 6; i++) b.add(K.rbox(2.6, .04, .153, .006, 1), M.satin(i % 2 ? 0x9a6434 : 0x8c5a2e), [0, -.021, -.43 + i * .16]); for (const x of [-1.1, 1.1]) for (const z of [-.4, .36]) b.add(K.rbox(.07, .56, .07, .008, 1), M.satin(0x6e4422), [x, -.32, z]);
    const tl = K.canvasTex(512, 512, (c, w) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = Math.round(14 * rnd(i * 13 + j, 4)); c.fillStyle = `rgb(${176 + v},${96 + v},${66 + v})`; c.fillRect(i * w / 8 + 1, j * w / 8 + 1, w / 8 - 2, w / 8 - 2); } }), fl = new T.Mesh(new T.PlaneGeometry(5, 2.2).rotateX(-HP), std(0xffffff, { map: tl, roughness: .8 })); fl.position.set(0, G, .05); fl.receiveShadow = true; root.add(fl);
    root.add(LAB.land(-12, 12, -16, -1.05, 60, 44, () => G - .12, (x, z) => { const n = fbm(x * 4, z * 4); return z > -2.1 ? n > .5 ? 0xd2a878 : 0xc69a68 : n > .5 ? 0x7ab044 : 0x689c3a; })); b.add(K.box(5, .12, .03), M.matte(0xa8502f), [0, G - .06, -1.05]); for (const x of [-1.32, 1.32]) b.add(K.cyl(.06, .065, 2.6, 18), M.satin(0xe8d8b8), [x, G + 1.3, -.92]).add(K.rbox(.2, .1, .2, .01, 1), M.satin(0xb5623a), [x, G + .05, -.92]);
    b.add(K.rbox(7, .42, .12, .03, 1), M.matte(0xdcc090), [0, G + .09, -2.15]).add(K.box(7, .09, .125), M.matte(0x9a5038), [0, G - .07, -2.15]).add(K.rbox(7.1, .035, .17, .012, 1), M.matte(0x9a5038), [0, G + .31, -2.15]); const bu = F0('bush', [[-1.05, -1.75, .42], [-.35, -1.85, .36], [.5, -1.8, .4], [1.2, -1.8, .46]].map(([x, z, q], i) => [x, G - .12, z, q, i * 2])); root.add(bu); for (const [x, z] of [[.1, -1.5], [-.7, -1.45]]) b.add(K.lathe([[0, 0], [.07, 0], [.1, .13], [.11, .13], [.11, .16], [.09, .16], [0, .13]], 20), M.matte(0xb5623a), [x, G - .12, z]); root.add(F0('fern', [[.1, G + .02, -1.5, .26, 0], [-.7, G + .02, -1.45, .24, 1]]));
    const W = []; for (let i = 0; i < 14; i++) W.push([(rnd(i, 1) - .5) * 9, G - .14, -3.4 - 4 * rnd(i, 2), .8 + .5 * rnd(i, 3), i]); LAB.wood(root, 'leaf', W); return B;
  };
  const PL = { lvdusk: s => yard(s, DUSK), lvday: s => yard(s, DAY), lvporch: porch }, old = LAB.where; LAB.where = (name, span, ...a) => PL[name] ? (LAB.bright = true, PL[name](span)) : old(name, span, ...a);
})();

/* ===== models/curiosity: mystery box, tracks in the mud, question wheels in a garden at dusk ===== */
/* Lab 30102. Load after 'stuff', 'normal', 'nutri', 'point', 'flora', 'fauna' and 'alive', before 'touch'.
   LAB.aq.thing(root, name) marble steel rubber key block stone eraser nothing: about .1 wide, stand on y = 0
   LAB.aq.box(root) closed box with two red handles, .4 wide, middle at y = 0, g.paint(colour) · LAB.aq.dial(root) scale with a round face, g.show(grams), g.top = height of its plate · LAB.aq.magnet(root) · LAB.aq.waves(root, n).put(i, [x, y, z], 0..1)
   LAB.aq.tag(root, [x, y, z], w, h, px, tilt).put(text with \n for a new line, background, colour) plate with one to four lines
   LAB.aq.MUD tracks: lanes, steps, painting · LAB.aq.walker(root, 'dog' | 'hen' | 'cycle' | 'child', size) looks to +x, g.go(metres) moves legs or wheels
   LAB.aq.roller(root, w, h, texts, colour) wheel with a text on every face, g.turn(v) · LAB.aq.flower(root, 'white' | 'red', size).open(0..1) · LAB.aq.moths(root, n).put([[x, y, z, size, white?]], t) · LAB.aq.lamp(root, size).on(0..1)
   Places: 'aqschool' (table under a tree at a school, table top y = 0), 'aqlane' (village lane after rain, stone edge in front), 'aqdusk' (garden in the evening, B.dark(0..1), B.stars(0..1)) */
(function () {
  const K = LAB.kit, M = K.mat, T = THREE, HP = Math.PI / 2, TP = Math.PI * 2, rnd = LAB.rnd, N = LAB.fn, F = LAB.fl, Q = LAB.aq = {}, O3 = [0, 0, 0], { fbm } = LAB.noise, two = f => { f(1); f(-1); };
  const geo = (k, f) => K.once('ask' + k, () => { const b = new N.Pen(); f(b); return b.done(); }), part = (g, k, f, pos = O3, mat = N.skin()) => { const m = K.mesh(geo(k, f), mat, pos); m.frustumCulled = false; g.add(m); return m; }, grp = (g, pos = O3) => { const q = new T.Group(); q.position.set(...pos); g.add(q); return q; };
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, envMapIntensity: .35 }, o));
  const lines = (c, t, W, H, fg, k = 1) => { const L = String(t).split('\n'), n = L.length; c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; let z = H * (n === 1 ? .62 : .84 / n) * k; for (const q of L) { c.font = `800 ${z}px system-ui,sans-serif`; const m = c.measureText(q).width; if (m > W * .93) z *= W * .93 / m; } c.font = `800 ${z}px system-ui,sans-serif`; L.forEach((q, i) => c.fillText(q, W / 2, H / 2 + (i - (n - 1) / 2) * Math.min(H * .94 / n, z * 1.16) + z * .04)); };
  Q.tag = (root, pos, w, h, px = 320, tilt = 0) => { const s = K.screen(w, h, px); s.userData.board = undefined; s.position.set(...pos); s.rotation.x = tilt; root.add(s); s.put = (t, bg = '#123a5c', fg = '#ffffff') => { s.visible = !!t; if (t) s.set([t, bg, fg].join('|'), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); lines(c, t, W, H, fg); }); }; return s; };

  /* ---------- mystery box ---------- */
  const THING = {
    marble(g) { g.add(K.mesh(new T.SphereGeometry(.04, 26, 18), new T.MeshPhysicalMaterial({ color: 0x3a9ae8, roughness: .05, clearcoat: 1, envMapIntensity: 1.5, emissive: 0x0a3a70, emissiveIntensity: .5 }), [0, .04, 0]), K.mesh(new T.SphereGeometry(.0405, 20, 12, .5, .9), M.satin(0xf8f4e0), [0, .04, 0], [.5, 0, .7])); },
    steel(g) { g.add(K.mesh(new T.SphereGeometry(.043, 26, 18), M.metal(0xdde4ea, .16), [0, .043, 0])); },
    rubber(g) { const m = K.mesh(new T.SphereGeometry(.046, 26, 18), M.matte(0xe0362e), [0, .046, 0]); g.add(m, K.mesh(new T.TorusGeometry(.0455, .004, 6, 30), M.matte(0xffd84a), [0, .046, 0], [HP - .5, .3, 0])); },
    key(g) { const m = std(0x59616b, { metalness: .55, roughness: .45 }), b = new K.Batch(); b.add(new T.TorusGeometry(.021, .0065, 8, 22).rotateX(HP), m, [-.036, .008, 0]).add(K.rbox(.072, .012, .012, .004, 1), m, [.02, .008, 0]).add(K.rbox(.01, .011, .03, .003, 1), m, [.047, .008, .018]).add(K.rbox(.01, .011, .022, .003, 1), m, [.029, .008, .014]); b.build(g); g.rotation.y = -.35; },
    block(g) { g.add(K.mesh(K.rbox(.074, .066, .066, .005, 1), M.satin(0xc98d4c), [0, .033, 0], [0, .35, 0])); for (const y of [.02, .034, .048]) g.add(K.mesh(K.box(.0755, .0016, .0675), M.matte(0x9a6430), [0, y, 0], [0, .35, 0], false)); },
    stone(g) { const s = K.mesh(N.thingGeo('stone'), M.matte(0x9aa0a6)); s.geometry.computeBoundingBox(); const q = s.geometry.boundingBox, w = q.max.x - q.min.x; s.scale.set(.1 / w, .05 / w, .08 / w); s.position.y = -q.min.y * .05 / w; g.add(s); },
    eraser(g) { g.add(K.mesh(K.rbox(.044, .03, .046, .008, 2), M.matte(0xfaf6f2), [-.024, .015, 0]), K.mesh(K.rbox(.05, .032, .048, .005, 2), M.matte(0x2f6fd0), [.018, .016, 0])); g.rotation.y = .35; },
    nothing(g) { g.add(K.mesh(new T.TorusGeometry(.036, .0045, 8, 34).rotateX(HP), M.matte(0xf8f4e8), [0, .006, 0])); g.add(K.mesh(K.box(.088, .005, .006), M.matte(0xf8f4e8), [0, .006, 0], [0, .8, 0])); }
  };
  Q.thing = (root, name) => { const g = new T.Group(), q = new T.Group(); THING[name](q); g.add(q); root.add(g); return g; };
  Q.box = root => {
    const g = new T.Group(), mat = std(0xd8902c, { roughness: .6 }), b = new K.Batch(), W = .4, H = .15, D = .2; g.add(K.mesh(K.rbox(W, H - .03, D, .012, 2), mat, [0, -.015, 0]), K.mesh(K.rbox(W + .014, .034, D + .014, .01, 2), mat, [0, H / 2 - .017, 0]));
    for (const x of [-.13, .13]) b.add(K.box(.022, H + .004, D + .019), M.satin(0x5e3a1c), [x, 0, 0]); two(k => b.add(K.cyl(.007, .007, .03, 10).rotateZ(HP), M.steel(), [k * (W / 2 + .012), 0, 0]).add(new T.SphereGeometry(.026, 18, 12), M.paint(0xdc2a2a), [k * (W / 2 + .034), 0, 0])); b.add(K.box(.036, .03, .01), M.brass(), [0, H / 2 - .03, D / 2 + .01]); b.build(g);
    const t = new T.Mesh(new T.PlaneGeometry(.096, .096), new T.MeshBasicMaterial({ toneMapped: false, map: K.canvasTex(190, 190, (c, w, h) => { c.fillStyle = '#fff6df'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5e3a1c'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#c8202c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 165px system-ui,sans-serif'; c.fillText('?', w / 2, h * .55); }) })); t.position.set(.067, -.016, D / 2 + .0015); g.add(t);
    g.paint = c => mat.color.setHex(c); g.W = W; g.H = H; root.add(g); return g;
  };
  /* Kitchen scale: 0 to 300 g, the green mark is the weight of an empty box */
  Q.dial = root => {
    const g = new T.Group(), b = new K.Batch(), r = .066, at = m => (m / 300 - .5) * 4.2; b.add(K.rbox(.23, .15, .15, .02, 2), M.satin(0x2f9aa0), [0, .077, 0]).add(K.rbox(.25, .014, .2, .006, 1), M.satin(0xf2f4f4), [0, .172, 0]).add(K.cyl(.02, .024, .03, 16), M.steel(), [0, .157, 0]).add(K.cyl(r + .007, r + .007, .012, 40).rotateX(HP), M.satin(0xf2f4f4), [0, .08, .076]); b.build(g);
    const f = new T.Mesh(new T.CircleGeometry(r, 40), new T.MeshBasicMaterial({ toneMapped: false, map: K.canvasTex(300, 300, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); const arc = (a, z, col) => { c.strokeStyle = col; c.lineWidth = 34; c.beginPath(); c.arc(0, 0, w * .39, at(a) - HP, at(z) - HP); c.stroke(); }; arc(155, 190, '#f6c23a'); arc(200, 262, '#e8632c'); arc(144, 155, '#1f9a48'); c.strokeStyle = '#26323c'; for (let m = 0; m <= 300; m += 25) { const a = at(m); c.lineWidth = m % 100 ? 4 : 8; c.beginPath(); c.moveTo(Math.sin(a) * w * .46, -Math.cos(a) * w * .46); c.lineTo(Math.sin(a) * w * .37, -Math.cos(a) * w * .37); c.stroke(); } }) })); f.position.set(0, .08, .0825); g.add(f);
    const p = grp(g, [0, .08, .086]); p.add(K.mesh(K.box(.006, .056, .003), M.satin(0xc8102c), [0, .02, 0], null, false), K.mesh(K.cyl(.009, .009, .006, 16).rotateX(HP), M.satin(0x26323c), null, null, false)); g.show = m => { p.rotation.z = -at(Math.max(0, Math.min(300, m))); }; g.top = .18; root.add(g); return g;
  };
  Q.magnet = root => { const g = new T.Group(), R = M.paint(0xd8242c), S = M.metal(0xdde2e6, .3), b = new K.Batch(); b.add(new T.TorusGeometry(.04, .016, 12, 24, Math.PI), R, O3, [0, 0, HP]); two(k => b.add(K.cyl(.016, .016, .04, 14).rotateZ(HP), R, [.02, k * .04, 0]).add(K.cyl(.0165, .0165, .024, 14).rotateZ(HP), S, [.05, k * .04, 0])); b.build(g); root.add(g); return g; };
  Q.waves = (root, n = 2) => { const L = Array.from({ length: n * 3 }, () => { const m = new T.Mesh(new T.RingGeometry(.9, 1, 40), new T.MeshBasicMaterial({ color: 0xfff0a0, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })); m.renderOrder = 7; m.visible = false; root.add(m); return m; }); return { put(i, p, u, c = 0xfff0a0) { for (let k = 0; k < 3; k++) { const m = L[i * 3 + k], v = u * 1.5 - k * .22; m.visible = u > 0 && u < 1 && v > 0 && v < 1; if (!m.visible) continue; m.position.set(...p); m.scale.setScalar(.03 + .13 * v); m.material.opacity = .9 * (1 - v); m.material.color.setHex(c); } } }; };

  /* ---------- tracks in the mud ---------- */
  /* Three lanes cross each other at three places. So the order of three walkers can be read for every pair. Places are [x, z] in metres on a field of W x D. */
  const U = Q.MUD = { W: 1.3, D: .5, LINE: { A: [[-.65, .15], [.65, -.15]], B: [[-.65, -.15], [.65, .15]], C: [[.2, -.25], [.42, .25]] }, STEP: { child: .145, dog: .08, hen: .075, cycle: .03 }, KIND: ['dog', 'cycle', 'child', 'hen'], PUD: [.1, .066] };
  const len = l => Math.hypot(U.LINE[l][1][0] - U.LINE[l][0][0], U.LINE[l][1][1] - U.LINE[l][0][1]);
  U.len = len; U.at = (l, s) => { const [p, q] = U.LINE[l], u = s / len(l); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; };
  U.meet = (a, b) => { const [p, q] = U.LINE[a], [r, t] = U.LINE[b], d1 = [q[0] - p[0], q[1] - p[1]], d2 = [t[0] - r[0], t[1] - r[1]], k = d1[0] * d2[1] - d1[1] * d2[0], u = ((r[0] - p[0]) * d2[1] - (r[1] - p[1]) * d2[0]) / k; return [p[0] + d1[0] * u, p[1] + d1[1] * u]; };
  U.PAIR = [['A', 'B'], ['A', 'C'], ['B', 'C']]; const sOf = (l, p) => Math.hypot(p[0] - U.LINE[l][0][0], p[1] - U.LINE[l][0][1]);
  /* Steps of a walker on a lane: one of them lies exactly on every crossing. hole = [x, z] of the puddle */
  U.steps = (kind, l, hole) => { const c = U.PAIR.filter(p => p.includes(l)).map(p => sOf(l, U.meet(...p))).sort((a, b) => a - b), n = Math.max(1, Math.round((c[1] - c[0]) / U.STEP[kind])), d = (c[1] - c[0]) / n, L = [], e = .03; for (let k = -40; k < 60; k++) { const s = c[0] + k * d; if (s > e && s < len(l) - e) L.push({ s, side: k & 1 ? 1 : -1 }); }
    if (!hole || kind !== 'child') return L; const inn = q => { const [x, z] = U.at(l, q.s); return Math.hypot((x - hole[0]) / (U.PUD[0] + .062), (z - hole[1]) / (U.PUD[1] + .062)) < 1; }, R = L.filter(q => !inn(q)), h = sOf(l, hole), bef = R.filter(q => q.s < h).pop(), aft = R.find(q => q.s > h); for (const q of [bef, aft]) if (q) R.push({ s: q.s, side: -q.side, pair: 1 }); return R.sort((a, b) => a.s - b.s); };
  const PERM = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  /* Mud number r: who walks on which lane, the true order, the order at the start (never the true one) */
  U.round = r => {
    const out = ['hen', 'dog', 'cycle', 'child'][r % 4], K3 = U.KIND.filter(k => k !== out), lane = {}; if (K3.includes('child')) { lane[r % 2 ? 'A' : 'B'] = 'child'; const o = K3.filter(k => k !== 'child').sort((a, b) => (b === 'cycle') - (a === 'cycle')); lane[r % 2 ? 'B' : 'A'] = o[0]; lane.C = o[1]; } else { lane.A = 'cycle'; lane.B = 'hen'; lane.C = 'dog'; }
    const t = r ? Math.floor(rnd(r, 11) * 6) : 0, f = r ? (t + 1 + Math.floor(rnd(r, 12) * 5)) % 6 : 4, cl = Object.keys(lane).find(l => lane[l] === 'child'), hole = cl && U.at(cl, sOf(cl, [0, 0]) - .37); return { r, kinds: K3, lane, order: PERM[t].map(i => K3[i]), start: PERM[f].map(i => K3[i]), hole, flip: r % 3 === 1 ? -1 : 1 };
  };
  U.laneOf = (m, k) => 'ABC'.split('').find(l => m.lane[l] === k);
  const px = (c, W) => W / U.W;
  U.ground = (c, W, H, m) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#9a6c42'; c.fillRect(0, 0, W, H); for (let i = 0; i < 420; i++) { c.fillStyle = ['rgba(120,80,46,.16)', 'rgba(176,130,84,.16)', 'rgba(94,62,36,.12)'][i % 3]; c.beginPath(); c.ellipse(rnd(i, 1) * W, rnd(i, 2) * H, 12 + 60 * rnd(i, 3), 6 + 22 * rnd(i, 4), rnd(i, 5) * 3, 0, 7); c.fill(); } for (let i = 0; i < 240; i++) { c.fillStyle = i % 2 ? 'rgba(74,48,28,.5)' : 'rgba(206,166,118,.5)'; c.beginPath(); c.arc(rnd(i, 6) * W, rnd(i, 7) * H, 1 + 2.2 * rnd(i, 8), 0, 7); c.fill(); }
    if (m.hole) { const s = px(c, W), x = (m.hole[0] * m.flip / U.W + .5) * W, y = (m.hole[1] / U.D + .5) * H; c.fillStyle = '#6a4526'; c.beginPath(); c.ellipse(x, y, (U.PUD[0] + .012) * s, (U.PUD[1] + .01) * s, 0, 0, 7); c.fill(); const g = c.createLinearGradient(0, y - U.PUD[1] * s, 0, y + U.PUD[1] * s); g.addColorStop(0, '#d4e8f4'); g.addColorStop(1, '#6aa6cc'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, U.PUD[0] * s, U.PUD[1] * s, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 4; c.beginPath(); c.ellipse(x - .02 * s, y - .012 * s, .05 * s, .026 * s, 0, 3.4, 5.2); c.stroke(); }
  };
  const DK = '#3a2312', RIM = '#d0a676', MID = '#85592f';
  /* One mark covers whatever lies below it */
  U.stamp = (c, W, H, m, kind, l, q) => {
    const s = px(c, W), [x0, z0] = U.at(l, q.s), [p, t] = U.LINE[l], a = Math.atan2(t[1] - p[1], (t[0] - p[0]) * m.flip), off = { child: .021, dog: .017, hen: .012 }[kind] * q.side; c.setTransform(1, 0, 0, 1, 0, 0); c.translate((x0 * m.flip / U.W + .5) * W, (z0 / U.D + .5) * H); c.rotate(a); c.scale(s, s); c.translate(0, off); c.lineJoin = c.lineCap = 'round';
    const el = (x, y, a0, b0, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a0, b0, r, 0, 7); c.fill(); };
    if (kind === 'child') { const P = e => { el(.017, 0, .04 + e, .022 + e, c.fillStyle); el(-.037, 0, .022 + e, .0175 + e, c.fillStyle); c.fillRect(-.03, -.012 - e, .03, .024 + 2 * e); }; c.fillStyle = RIM; P(.0045); c.fillStyle = DK; P(0); c.strokeStyle = '#8a5c34'; c.lineWidth = .0036; for (const x of [-.046, -.036, -.027, .0, .012, .024, .036, .046]) { const w = x < -.02 ? .011 : x > .04 ? .01 : .0155; c.beginPath(); c.moveTo(x, -w); c.lineTo(x + .004, 0); c.lineTo(x, w); c.stroke(); } }
    else if (kind === 'dog') { el(.002, 0, .047, .037, RIM); el(.002, 0, .044, .034, MID); el(-.014, 0, .018, .02, DK); for (const [x, y, r] of [[.01, -.022, -.4], [.023, -.0085, -.1], [.023, .0085, .1], [.01, .022, .4]]) el(x, y, .0105, .0068, DK, r); }
    else { el(.01, 0, .046, .035, RIM); el(.01, 0, .043, .032, MID); c.strokeStyle = DK; c.lineWidth = .0085; for (const [x, y] of [[.045, 0], [.032, -.026], [.032, .026], [-.026, 0]]) { c.beginPath(); c.moveTo(-.006, 0); c.lineTo(x, y); c.stroke(); } }
  };
  /* Part of a tyre line from s0 to s1 */
  U.tyre = (c, W, H, m, l, s0, s1) => {
    const s = px(c, W), [x0, z0] = U.at(l, 0), [p, t] = U.LINE[l], a = Math.atan2(t[1] - p[1], (t[0] - p[0]) * m.flip), w = .018; c.setTransform(1, 0, 0, 1, 0, 0); c.translate((x0 * m.flip / U.W + .5) * W, (z0 / U.D + .5) * H); c.rotate(a); c.scale(s, s); c.fillStyle = RIM; c.fillRect(s0 - .001, -w - .0045, s1 - s0 + .002, 2 * w + .009); c.fillStyle = DK; c.fillRect(s0 - .001, -w, s1 - s0 + .002, 2 * w);
    c.strokeStyle = '#8a5c34'; c.lineWidth = .0045; c.lineCap = 'butt'; for (let k = Math.ceil(s0 / .018); k * .018 < s1; k++) { const x = k * .018; c.beginPath(); c.moveTo(x - .006, -w); c.lineTo(x + .004, 0); c.lineTo(x - .006, w); c.stroke(); }
  };
  /* Paints everything that walker k leaves between s0 and s1 of its way */
  U.trail = (c, W, H, m, k, s0, s1) => { const l = U.laneOf(m, k); if (k === 'cycle') { if (s1 > s0) U.tyre(c, W, H, m, l, Math.max(0, s0), Math.min(len(l), s1)); } else for (const q of U.steps(k, l, m.hole)) if (q.s > s0 && q.s <= s1) U.stamp(c, W, H, m, k, l, q); };
  U.paint = (c, W, H, m, order) => { U.ground(c, W, H, m); for (const k of order) U.trail(c, W, H, m, k, -1, 9); };
  /* Which crossings look the same in the order L as in the true order? → [[pair of walkers, place, same?], ...] */
  U.compare = (m, L) => U.PAIR.map(([a, b]) => { const p = m.lane[a], q = m.lane[b], [x, z] = U.meet(a, b), later = O => O.indexOf(p) > O.indexOf(q) ? p : q; return { pair: [p, q], at: [x * m.flip, z], top: later(m.order), ok: later(m.order) === later(L) }; });

  /* ---------- who walked here ---------- */
  Q.walker = (root, kind, size = .25) => {
    const g = new T.Group(), q = grp(g); root.add(g); g.kind = kind;
    if (kind === 'dog') { const d = LAB.lv.make(q, 'puppy', size); g.go = v => d.leg.forEach((l, i) => { l.rotation.z = .5 * Math.sin(v * 26 / size * .25 + (i % 3 ? Math.PI : 0)); }); }
    else if (kind === 'hen') { const h = LAB.nb.pet(q, 'hen'); h.scale.setScalar(size); g.go = v => { q.rotation.z = .07 * Math.sin(v * 60); q.position.y = .006 * Math.abs(Math.sin(v * 60)); }; }
    else if (kind === 'child') { const c = LAB.nu.kid(q, O3, size * 1.15, { shirt: 0x2f8fd0, legs: 0xb8324a, skin: 0xa86c42, long: true }); c.rotation.y = HP; g.go = v => { const a = .55 * Math.sin(v * 21.7); c.pose(a, -a, -a, a); }; g.jump = u => { q.position.y = .09 * Math.sin(Math.PI * u); if (u > 0 && u < 1) c.pose(-2.4, -2.4, -.5, -.3, .3); }; }
    else {
      const c = grp(q); c.scale.setScalar(size * 1.15); const r = .25, wheel = x => { const w = grp(c, [x, r, 0]); part(w, 'wheel', b => { b.add(new T.TorusGeometry(r - .02, .024, 8, 30), 0x1c1e22).add(new T.TorusGeometry(r - .045, .01, 6, 30), 0xc8d0d8); for (let i = 0; i < 6; i++) b.add(new T.CylinderGeometry(.005, .005, 2 * r - .08, 4), 0xc8d0d8, O3, [0, 0, i * Math.PI / 6]); b.ball(O3, [.03, .03, .045], 0x8a929a, O3, 8, 6); }); return w; }, w = [wheel(-.36), wheel(.36)];
      part(c, 'frame', b => { const R = 0x1f8a5a, l = (p, q0, z = .018, col = R) => b.limb(p, q0, z, z, col, 7); l([-.36, r, 0], [-.08, .24, 0]); l([-.08, .24, 0], [-.16, .56, 0]); l([-.36, r, 0], [-.16, .54, 0], .014); l([-.15, .5, 0], [.24, .55, 0]); l([-.08, .24, 0], [.25, .5, 0]); l([.22, .64, 0], [.36, r, 0]); l([.22, .64, 0], [.25, .72, 0], .014, 0xc8d0d8); l([.24, .72, -.15], [.24, .72, .15], .013, 0xc8d0d8); two(k => b.limb([.24, .72, k * .15], [.19, .72, k * .17], .018, .018, 0x22252a, 6)); b.ball([-.17, .6, 0], [.1, .03, .055], 0x3a2418, O3, 12, 8); l([-.52, .44, .0], [-.2, .46, 0], .012, 0x3a4048); l([-.36, r, 0], [-.48, .44, 0], .01, 0x3a4048); b.add(new T.TorusGeometry(.05, .012, 6, 18), 0x8a929a, [-.08, .24, .03]); });
      const kid = LAB.nu.kid(c, [-.15, .215, 0], 1, { shirt: 0xf0a428, legs: 0x3a4a6a, skin: 0x8a5632 }); kid.rotation.y = HP; g.go = v => { w.forEach(e => { e.rotation.z = -v / (r * size * 1.15); }); const a = v * 14; kid.pose(-1.18, -1.18, -.62 + .3 * Math.sin(a), -.62 - .3 * Math.sin(a), .05); };
    }
    g.go(0); return g;
  };

  /* ---------- question wheels and garden ---------- */
  Q.roller = (root, w, h, texts, bg, fg = '#1c2a38') => {
    const g = new T.Group(), n = texts.length, R = h / 2 / Math.tan(Math.PI / n), m = texts.map((t, i) => { const q = grp(g); q.rotation.x = i * TP / n; const f = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ toneMapped: false, map: K.canvasTex(640, Math.round(640 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(90,50,20,.55)'; c.lineWidth = 7; c.strokeRect(3, 3, W - 6, H - 6); lines(c, t, W, H, fg, .88); }) })); f.position.z = R; q.add(f); return q; });
    g.add(K.mesh(new T.CylinderGeometry(R * 1.08, R * 1.08, w - .002, n).rotateY(Math.PI / n).rotateZ(HP), std(0xc89a5c), null, null, false)); for (const k of [-1, 1]) g.add(K.mesh(new T.CylinderGeometry(R * 1.02, R * 1.02, .01, n).rotateZ(HP).rotateX(HP), M.satin(0x8a5a30), [k * (w / 2 + .005), 0, 0])); g.R = R; g.turn = v => { g.rotation.x = -v * TP / n; m.forEach((q, i) => { const d = Math.abs(((i - v) % n + n * 1.5) % n - n / 2); q.visible = d < .8; }); }; root.add(g); return g;
  };
  const petal = (L, w, c, e) => K.once('askPetal' + [L, w, c], () => { const n = 7, m = 4, P = [], C = [], I = [], A = new T.Color(c), B = new T.Color(e), D = new T.Color(); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m * 2 - 1, W = w * Math.pow(Math.sin(Math.PI * Math.min(1, .12 + .83 * u)), .8); P.push(v * W, L * u, .18 * W * v * v + .16 * L * u * u); D.copy(B).lerp(A, Math.min(1, u * 1.8)); C.push(D.r, D.g, D.b); if (i < n && j < m) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; });
  const pm = () => K.once('askPm', () => new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .7, emissive: 0x404040, emissiveIntensity: .35, envMapIntensity: .3 }));
  /* Pot with a plant and three flowers; white = moonflower, red = hibiscus */
  Q.flower = (root, kind, size = .3) => {
    const g = new T.Group(), red = kind === 'red', F3 = [[-.2, .86, .12, -.35], [.2, .98, .06, .3], [.02, .64, .25, 0]], fl = []; g.scale.setScalar(size); root.add(g);
    part(g, 'pot', b => b.add(K.lathe([[0, 0], [.17, 0], [.23, .25], [.25, .25], [.25, .31], [.21, .31], [.2, .27], [0, .27]], 24), (x, y, z) => y > .265 && Math.hypot(x, z) < .2 ? 0x4a3020 : 0xc06a3c));
    part(g, 'plant' + kind, b => { for (const [x, y, z] of F3) b.limb([x * .2, .26, z * .2], [x * .9, y - .04, z * .9], .018, .012, 0x4a7a2c, 6); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .1 + .2 * rnd(i, 2), y = .36 + .5 * rnd(i, 3); b.ball([r * Math.cos(a), y, r * Math.sin(a) * .8], [.085, .03, .06], i % 3 ? 0x3f8a34 : 0x58a040, [.5 * Math.sin(a), -a, .5 * Math.cos(a)], 7, 5); } });
    for (const [x, y, z, t] of F3) { const f = grp(g, [x, y, z]); f.rotation.set(.95, 0, -t, 'YXZ'); const P = Array.from({ length: 5 }, (_, i) => { const a = grp(f); a.rotation.y = i * TP / 5; const p = K.mesh(petal(.2, red ? .1 : .12, red ? 0xe0243a : 0xffffff, red ? 0x8a1020 : 0xe8f0b0), pm(), null, null, false); a.add(p); return p; }); if (red) part(f, 'stamen', b => b.limb([0, 0, 0], [0, .16, .0], .008, .007, 0xf8d040, 5).ball([0, .17, 0], [.022, .03, .022], 0xf8c020, O3, 7, 5)); fl.push({ f, P }); }
    g.open = u => fl.forEach(({ P }, i) => { const v = K.clamp(u * 1.3 - i * .12, 0, 1); P.forEach(p => { p.rotation.x = .06 + 1.02 * v; p.scale.set(.5 + .5 * v, .82 + .18 * v, 1); }); }); g.open(0); return g;
  };
  Q.moths = (root, n) => {
    const o = new T.Object3D(), I = (ge, m) => { const q = new T.InstancedMesh(ge, m, n); q.frustumCulled = false; root.add(q); return q; }, ball = new T.SphereGeometry(1, 8, 6).scale(.3, .1, .1), wing = new T.Shape([[.14, 0], [.3, .5], [-.02, .62], [-.24, .34], [-.14, 0]].map(p => new T.Vector2(...p))), wg = new T.ShapeGeometry(wing).rotateX(HP), mk = (c, w) => [I(ball, std(c, { emissive: c, emissiveIntensity: .25 })), ...[1, -1].map(k => I(wg.clone().scale(1, 1, k), new T.MeshStandardMaterial({ color: w, side: T.DoubleSide, roughness: .8, emissive: w, emissiveIntensity: .45 })))], S = [mk(0x5a3a1e, 0xa8713c), mk(0xe8e0cc, 0xfffaec)];
    return { put(L, t) { S.forEach((G, j) => { const M1 = L.filter(q => !!q[4] === !!j); G.forEach((m, k) => { m.count = M1.length; m.visible = M1.length > 0; M1.forEach(([x, y, z, s], i) => { const f = .55 * Math.sin(t * 16 + i * 2 + j); o.position.set(x, y, z); o.rotation.set(0, i * 1.9 + .6 * Math.sin(t * .8 + i), .25); o.scale.setScalar(s); o.updateMatrix(); if (k) { const r = new T.Matrix4().makeRotationX((k === 1 ? -1 : 1) * (.55 + f)); o.matrix.multiply(r); } m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }); }); } };
  };
  Q.lamp = (root, size = .45) => {
    const g = new T.Group(), b = new K.Batch(), d = std(0x28424e, { roughness: .5 }); b.add(K.cyl(.1, .13, .05, 20), d, [0, .025, 0]).add(K.cyl(.022, .028, .72, 14), d, [0, .4, 0]).add(K.cyl(.09, .05, .04, 20), d, [0, .775, 0]).add(K.lathe([[0, .13], [.06, .1], [.15, .02], [.15, 0], [0, 0]], 24), d, [0, .975, 0]).add(K.rbox(.2, .014, .13, .004, 1), M.satin(0x1c3a78), [0, 1.11, 0], [.25, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * HP + .78; b.add(K.cyl(.006, .006, .19, 6), d, [.085 * Math.cos(a), .885, .085 * Math.sin(a)]); } b.build(g);
    const gm = new T.MeshStandardMaterial({ color: 0xbfc8c4, emissive: 0xffc860, emissiveIntensity: 1.4, roughness: .4 }), halo = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending, map: K.canvasTex(128, 128, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,214,130,.75)'); q.addColorStop(.35, 'rgba(255,196,96,.26)'); q.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }) })), light = new T.PointLight(0xffc878, 1, 3.2 * size / .45, 1.6);
    g.add(K.mesh(new T.CylinderGeometry(.075, .062, .17, 20), gm, [0, .885, 0], null, false)); halo.position.set(0, .885, .1); halo.renderOrder = 3; light.position.set(0, .86, .22); g.add(halo, light); g.scale.setScalar(size); g.head = .885 * size; g.on = u => { gm.emissiveIntensity = 1.5 * u; halo.material.opacity = u; halo.visible = u > .01; light.intensity = 1.1 * u; }; g.on(1); root.add(g); return g;
  };

  /* ---------- places ---------- */
  const open = (span, o) => {
    const S = LAB.engine.stage(span), root = S.root, g = new T.Group(); root.add(g); const dome = new T.MeshBasicMaterial({ map: o.map || F.sky(o.sky), side: T.BackSide, fog: false, depthWrite: false }), d = new T.Mesh(new T.SphereGeometry(60, 32, 20), dome); d.renderOrder = -10; root.add(d); S.scene.fog = new T.Fog(o.fog, 8, 46); S.scene.background = new T.Color(o.fog); const B = { scene: S.scene, root, s0: { root }, g, b: new K.Batch(), S, dome };
    S.scene.traverse(e => { if (e.isHemisphereLight) { e.color.setHex(o.up || 0xd6eaff); e.groundColor.setHex(0x7a7a58); e.intensity = o.hemi || .62; B.hemi = e; } if (e.isDirectionalLight) { if (e.castShadow) { e.color.setHex(o.sun || 0xfff0d4); e.intensity = o.key || 1.2; B.sun = e; } else e.intensity = .16; } }); return B;
  };
  const green = (x, z) => { const n = fbm(x * 5, z * 5); return n > .52 ? 0x74b044 : n > .42 ? 0x66a23c : 0x5a9434; }, far = (root, y, z0, n, near = []) => { const W = near.slice(); for (let i = 0; i < n; i++) W.push([(rnd(i, 1) - .5) * 15, y, z0 - 5 * rnd(i, 2), .9 + .7 * rnd(i, 3), i]); LAB.wood(root, 'leaf', W); root.children.slice(-2).forEach(e => { e.castShadow = false; }); };
  const tufts = (root, P) => { const I = new T.InstancedMesh(N.thingGeo('tuft'), N.skin(), P.length), o = new T.Object3D(); P.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = i * 2; o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.frustumCulled = false; root.add(I); };
  const school = span => {
    const B = open(span, { sky: 'mild', fog: 0xc4def0 }), { root, b } = B, G = -.62, cloth = K.canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#2c6a78'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 32; i += 2) c.fillRect(i * w / 32, 0, w / 32, h); for (let i = 0; i < 16; i += 2) c.fillRect(0, i * h / 16, w, h / 16); c.strokeStyle = '#e8c468'; c.lineWidth = 9; c.strokeRect(22, 22, w - 44, h - 44); });
    b.add(K.rbox(2.3, .05, 1.02, .01, 1), M.satin(0x8a5a30), [0, -.03, -.08]); for (const x of [-1, 1]) for (const z of [-.5, .34]) b.add(K.rbox(.07, .6, .07, .01, 1), M.satin(0x6e4422), [x, -.34, z]); const t = new T.Mesh(new T.PlaneGeometry(2.1, .96).rotateX(-HP), std(0xffffff, { map: cloth, roughness: .95 })); t.position.set(0, -.002, -.08); t.receiveShadow = true; root.add(t);
    root.add(LAB.land(-12, 12, -16, 2, 60, 46, () => G, (x, z) => { const n = fbm(x * 3, z * 3); return z > -3.2 ? n > .5 ? 0xd2a878 : 0xc69a68 : n > .5 ? 0x74b044 : 0x66a23c; }));
    /* school house */
    const Z = -3.6, wall = M.matte(0xf4e2b0), band = M.matte(0x2f7fb0), wd = M.matte(0x7a4a26); b.add(K.box(5.4, 1.5, .5), wall, [.2, G + .75, Z - .25]).add(K.box(5.4, .3, .51), band, [.2, G + .15, Z - .245]).add(K.box(5.8, .07, 1.0), M.matte(0xb5502e), [.2, G + 1.52, Z + .05], [.14, 0, 0]); for (const x of [-1.9, .2, 2.3]) b.add(K.box(.46, .95, .03), wd, [x, G + .48, Z + .01]); for (const x of [-.85, 1.25]) { b.add(K.box(.6, .46, .03), wd, [x, G + .78, Z + .01]).add(K.box(.52, .38, .035), M.matte(0x9ccbe0), [x, G + .78, Z + .012]); for (const k of [-.13, 0, .13]) b.add(K.box(.018, .38, .05), wd, [x + k, G + .78, Z + .015]); } for (const x of [-2.4, -.3, .75, 2.8]) b.add(K.cyl(.035, .035, 1.45, 10), M.matte(0xf8f4e8), [x, G + .72, Z + .48]);
    far(root, G - .05, -6.4, 12, [[-1.75, G, -2.2, 1.1, 3], [2.1, G, -2.5, 1.2, 5]]); tufts(root, Array.from({ length: 10 }, (_, i) => [(rnd(i, 4) - .5) * 5, G, -2.3 - .9 * rnd(i, 5), .14])); return B;
  };
  const lane = span => {
    const B = open(span, { sky: 'wet', fog: 0xbcd0dc, hemi: .66, key: 1.05 }), { root, b } = B; root.add(LAB.land(-2.2, 2.2, -1.6, .3, 80, 40, (x, z) => .006 * (fbm(x * 6, z * 6) - .5) - .005, (x, z) => { const n = fbm(x * 6, z * 6); return z < -.42 - .05 * n ? green(x, z) : n > .5 ? 0x9a6c42 : 0x8c5f38; }), LAB.land(-13, 13, -20, -1.6, 50, 30, () => -.01, green));
    b.add(K.rbox(3.2, .06, .62, .012, 1), M.matte(0xd6ccb8), [0, .002, .56]); for (let i = -3; i <= 3; i++) b.add(K.box(.006, .002, .6), M.matte(0xa89e8a), [i * .46 + .23, .0325, .56]);
    for (let i = -11; i <= 11; i++) b.add(K.cyl(.016, .018, .3, 8), M.matte(0x9a7040), [i * .2, .14, -.98]); two(k => b.add(K.cyl(.011, .011, 4.6, 6).rotateZ(HP), M.matte(0xb08450), [0, .15 + k * .07, -.97]));
    tufts(root, Array.from({ length: 22 }, (_, i) => [(i - 10.5) * .155 + .05 * rnd(i, 3), 0, -.5 - .34 * rnd(i, 4), .09 + .06 * rnd(i, 5)])); far(root, -.05, -3, 18, [[-1.3, 0, -1.7, .9, 3], [1.5, 0, -1.8, 1, 5]]); return B;
  };
  const dusk = span => {
    const map = K.canvasTex(64, 512, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h * .53); for (const [u, v] of [[0, '#1c2f6a'], [.6, '#3f4f96'], [.8, '#7a6aa8'], [.9, '#c8808c'], [1, '#f4b878']]) q.addColorStop(u, v); c.fillStyle = q; c.fillRect(0, 0, w, h); }), B = open(span, { map, fog: 0x8a7a90, up: 0xbcb4e8, hemi: .6, sun: 0xffc090, key: .55 }), { root, b } = B;
    root.add(LAB.land(-2.4, 2.4, -2, .16, 90, 50, (x, z) => .01 * (fbm(x * 4, z * 4) - .5), (x, z) => { const n = fbm(x * 6, z * 6); return n > .52 ? 0x5f9a44 : n > .42 ? 0x528a3c : 0x467a34; }), LAB.land(-13, 13, -20, -2, 50, 26, () => -.01, (x, z) => fbm(x * 2, z * 2) > .5 ? 0x4a7a3a : 0x3f6c34));
    for (let i = -14; i <= 14; i++) { b.add(K.rbox(.075, .24, .016, .005, 1), M.matte(0xe4dccc), [i * .15, .12, -.95]).add(new T.ConeGeometry(.053, .05, 4).rotateY(Math.PI / 4), M.matte(0xe4dccc), [i * .15, .262, -.95], O3, [1, 1, .22]); } b.add(K.box(4.4, .026, .014), M.matte(0xc8bea8), [0, .09, -.962]).add(K.box(4.4, .026, .014), M.matte(0xc8bea8), [0, .19, -.962]);
    b.add(K.box(4, .5, .02), M.matte(0x7a4e2c), [0, -.255, .17]).add(K.rbox(4, .022, .07, .006, 1), M.matte(0x9a6a3c), [0, .002, .165]); tufts(root, Array.from({ length: 16 }, (_, i) => [(i - 7.5) * .2, 0, -.72 - .16 * rnd(i, 4), .07 + .04 * rnd(i, 5)])); far(root, -.1, -4.2, 20, [[-1.9, 0, -2.1, 1, 3], [2.6, 0, -2.6, 1.05, 5]]);
    const stars = F.dots(root, new T.IcosahedronGeometry(.03, 1), new T.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, toneMapped: false }), 90), P = Array.from({ length: 90 }, (_, i) => [-5.4 + 10.8 * rnd(i, 21), .78 + 1.9 * rnd(i, 22), -9, .35 + .75 * rnd(i, 23)]); B.stars = n => stars.put(P.slice(0, Math.round(n))); B.starAt = P;
    const C0 = new T.Color(0xffffff), C1 = new T.Color(0x2c3a78), Fg = new T.Color(0x8a7a90); B.dark = u => { B.dome.color.copy(C0).lerp(C1, u); B.scene.fog.color.copy(Fg).multiply(B.dome.color); B.hemi.intensity = .66 - .34 * u; B.sun.intensity = .6 - .42 * u; }; B.dark(.3); return B;
  };
  const PL = { aqschool: school, aqlane: lane, aqdusk: dusk }, old = LAB.where; LAB.where = (name, span, ...a) => PL[name] ? (LAB.bright = true, PL[name](span)) : old(name, span, ...a);
})();

/* ===== hands-on: touch the 3D scene ===== */
/* A sim with a `touch` object can be used with finger or mouse on the picture:
   touch = { y: height of the plane, grab(p) → true to take hold (the camera then stays still), move(p), up(moved), tap(p) = short press beside the object }. p = point in the scene. */
(function () {
  const T = THREE, ray = new T.Raycaster(), v = new T.Vector2(), pl = new T.Plane(), app = () => LAB.app, sim = () => app() && app().sim;
  let held = null, press = null;
  const at = e => { const s = sim(), r = document.getElementById('gl').getBoundingClientRect(), p = new T.Vector3(); v.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(v, LAB.engine.controls.object); pl.set(new T.Vector3(0, 1, 0), -(s.touch.y || 0)); return ray.ray.intersectPlane(pl, p) ? p : null; };
  const show = () => { sim().sync(); LAB.engine.dirty = true; app().syncUI(); }, manual = () => { if (app().mode === 'auto') document.getElementById('mManual').click(); };
  const on = e => e.target && e.target.id === 'gl' && sim() && sim().touch;
  document.addEventListener('pointerdown', e => {
    if (!on(e) || e.button) return; if (press || held) { press = null; return; } const s = sim(), p = at(e); if (!p) return;
    if (s.touch.grab && s.touch.grab(p, true)) { manual(); s.touch.grab(p); held = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; e.stopPropagation(); e.preventDefault(); show(); } else press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
  }, true);
  document.addEventListener('touchstart', e => { if (held && on(e)) { e.stopPropagation(); e.preventDefault(); } }, { capture: true, passive: false });
  document.addEventListener('pointermove', e => {
    if (held && e.pointerId === held.id) { if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > 4) held.moved = true; const p = held.moved && at(e); if (p) { sim().touch.move(p); show(); } return; }
    if (e.pointerType === 'mouse' && !e.buttons && on(e)) { const p = at(e), s = sim(); e.target.style.cursor = p && s.touch.grab && s.touch.grab(p, true) ? 'grab' : s.touch.tap ? 'pointer' : ''; } else if (e.target && e.target.id === 'gl' && !on(e)) e.target.style.cursor = '';
  }, true);
  document.addEventListener('pointerup', e => {
    if (held && e.pointerId === held.id) { const m = held.moved; held = null; sim().touch.up(m); show(); return; }
    if (press && e.pointerId === press.id) { const q = press; press = null; if (Math.hypot(e.clientX - q.x, e.clientY - q.y) < 8 && e.timeStamp - q.t < 600 && on(e) && sim().touch.tap) { const p = at(e); if (p) { manual(); sim().touch.tap(p); show(); } } }
  }, true);
  document.addEventListener('pointercancel', () => { if (held) { held = null; sim().touch.up(false); show(); } press = null; }, true);
})();

/* ===== tabs/1-the-mystery-box ===== */
(function () {
  const K = LAB.kit, M = K.mat, P = LAB.pick, T = THREE, HP = Math.PI / 2, AQ = LAB.aq;
  /* [model, name, text on its plate, moves: r rolls, s slides, n nothing, sound: c clink, k knock, t thud, n silent, magnet pulls 1, weight in g, tilt in degrees at which it starts] */
  const BOX = (() => {
    const L = [['marble', 'glass marble', 'glass\nmarble', 'r', 'c', 0, 22, 3], ['steel', 'steel ball', 'steel\nball', 'r', 'c', 1, 75, 3], ['rubber', 'rubber ball', 'rubber\nball', 'r', 't', 0, 20, 4], ['key', 'iron key', 'iron\nkey', 's', 'c', 1, 28, 17], ['block', 'wooden block', 'wooden\nblock', 's', 'k', 0, 24, 21], ['stone', 'flat stone', 'flat\nstone', 's', 'k', 0, 80, 23], ['eraser', 'soft eraser', 'soft\neraser', 's', 't', 0, 20, 28], ['nothing', 'nothing', 'nothing\nat all', 'n', 'n', 0, 0, 99]];
    const val = { m: q => q[3], s: q => q[4], g: q => q[5] ? 'y' : 'n', w: q => q[6] > 50 ? 'h' : q[6] > 0 ? 'l' : 'e' }, KEY = ['m', 's', 'g', 'w'], truth = i => Object.fromEntries(KEY.map(k => [k, val[k](L[i])]));
    const clash = (i, c) => KEY.find(k => c[k] && val[k](L[i]) !== c[k]), fits = c => L.map((_, i) => i).filter(i => !clash(i, c)), TEST = { m: 'Tilt the box.', s: 'Shake the box.', g: 'Hold the magnet to the box.', w: 'Put the box on the scale.' }, SND = { c: 'clink', k: 'knock', t: 'thud' };
    const why = (i, c) => { const k = clash(i, c), n = L[i][1], v = val[k](L[i]), no = i === 7; if (k === 'm') return no ? 'Something moves in there. So the box is not empty.' : c.m === 'n' ? `Nothing moves in the box. But the ${n} would move.` : c.m === 'r' ? `It rolls at a gentle tilt. Does the ${n} roll?` : `It slides only when the box is steep. But the ${n} rolls.`; if (k === 's') return no ? 'You heard a sound. So the box is not empty.' : c.s === 'n' ? `The box makes no sound. The ${n} would go “${SND[v]}”.` : `You heard “${SND[c.s]}”. But the ${n} goes “${SND[v]}”.`; if (k === 'g') return c.g === 'y' ? no ? 'The magnet pulls something. So the box is not empty.' : `The magnet pulls it. But it does not pull the ${n}.` : `The magnet does not pull it. But it pulls the ${n}.`; return no ? 'The box is heavier than an empty one.' : c.w === 'e' ? `The box weighs as much as an empty one. The ${n} would add weight.` : c.w === 'h' ? `The box is much heavier than an empty one. The ${n} is light.` : `The box is only a little heavier. The ${n} is heavy.`; };
    /* What Check says. c = clues found, out = crossed out (array of true or false) */
    const judge = (c, out) => {
      const F = fits(c), left = L.map((_, i) => i).filter(i => !out[i]), n = KEY.filter(k => c[k]).length, bad = left.filter(i => !F.includes(i)), over = F.filter(i => out[i]);
      if (!n) return { k: 'none', v: ['equation', 'Ask the box first', 'You have no clue yet. Tilt the box, shake it, or use the magnet or the scale.'] };
      if (over.length) return { k: 'over', F, v: ['equation', `The ${L[over[0]][1] === 'nothing' ? 'empty box' : L[over[0]][1]} still fits`, 'No clue speaks against it yet. Tap it to bring it back.'] };
      if (bad.length) return { k: 'bad', F, v: ['equation', `${bad.length === 1 ? 'One thing does' : bad.length + ' things do'} not fit`, why(bad[0], c)] };
      if (F.length > 1) { const t = KEY.find(k => !c[k] && new Set(F.map(i => val[k](L[i]))).size > 1); return { k: 'more', F, v: ['equation', `Good so far: ${F.length} things still fit`, `Get another clue. ${TEST[t]}`] }; }
      return { k: 'ok', F, v: ['equation rest', F[0] === 7 ? 'It fits: nothing at all!' : `It fits: the ${L[F[0]][1]}`, F[0] === 7 ? '“Nothing” is an answer, too. Nobody opened the box, but nothing else fits your clues.' : `${n === 1 ? 'One clue was' : n + ' clues were'} enough. Nobody opened the box, but nothing else fits.`] };
    };
    return { L, KEY, val, truth, clash, fits, judge, why };
  })();
  const L = BOX.L, NT = L.length, cap = t => t[0].toUpperCase() + t.slice(1), ORD = [0, 3, 7, 5, 1, 6, 4, 2], inside = r => ORD[(r + 3 * Math.floor(r / 8)) % 8], COL = [0xd8902c, 0x3a8ad0, 0xc8489a, 0x4aa05a, 0xd85a3a, 0x8a62c8, 0xe0b428, 0x3aa8a0];
  const WORD = { m: { r: 'rolls', s: 'slides', n: 'nothing moves' }, s: { c: 'clink', k: 'knock', t: 'soft thud', n: 'no sound' }, g: { y: 'pulls', n: 'does not pull' }, w: { h: 'much heavier', l: 'a little more', e: 'like empty' } }, BANG = { c: 'clink!', k: 'knock!', t: 'thud' };
  /* Places in the picture */
  const PY = .165, PZ = .13, BX = .06, SX = -.43, SZ = .1, sx = i => (i - 3.5) * .174, SY = .245, ZS = -.36, HOME = [.5, .03, .17], DEG = Math.PI / 180, AMAX = 35;
  const DEMO = { 1: 4, 2: 3, 3: 1 };
  LAB.act({
    nav: 'The mystery box', title: 'What is in the box?', startLabel: 'Check', hold: 3.4, keep: 6, cam: { target: [0, .18, -.02], dir: [0, .42, 1], w: 1.36, wNarrow: 1.32, h: .62 },
    explain: 'Which thing from the shelf is in the box? Or is it empty? It stays closed. Ask it with your hands: tilt, shake, magnet, scale. Each answer is a clue. Cross out what does not fit.',
    params: [{ key: 'a', type: 'range', label: 'Tilt the box', min: -AMAX, max: AMAX, step: 1, dec: 0, unit: '', def: 0, fmt: v => v ? (Math.abs(v) < 14 ? 'gentle, ' : 'steep, ') + (v > 0 ? 'to the left' : 'to the right') : 'level' }, { key: 'i', type: 'range', label: 'Look at', min: 1, max: NT, step: 1, dec: 0, unit: '', def: 1, fmt: v => L[v - 1][1] }, { key: 'k', type: 'pad', label: 'Use your hands, or press', options: P(['shake', 'Shake'], ['mag', 'Magnet'], ['weigh', 'Weigh'], ['out', 'Cross out'], ['new', 'Next box']) }],
    reads: [{ k: 'm', label: 'It moves', c: 'amber' }, { k: 's', label: 'You hear', c: 'cyan' }, { k: 'g', label: 'The magnet', c: 'net' }, { k: 'w', label: 'Weight of the box' }], table: true,
    steps: ['Lift a red handle slowly. When does something move?', 'Drag the box to and fro: shake it. Drag it onto the scale. Drag the magnet onto it.', 'Tap all things that do not fit your clues.', 'Only one left? Press Check.'],
    remember: ['You can find out a lot without opening a box.', 'Look, listen, feel and measure: these are observations.', 'Every clue rules out some answers.', 'If two answers still fit, you need one more clue.'],
    auto: [{ set: { d: 1, a: 0 }, say: 'Tilt it gently, then steeply. When does it move?' }, { set: { d: 2, a: 0 }, say: 'Magnet and scale tell you more.' }, { set: { d: 3, a: 0 }, say: 'Each clue crosses out some things. One is left.' }],
    note: 'Things drawn larger. The green mark on the scale: an empty box.', start: { d: '', a: 0, i: 1 },
    make(s, { root, b }) {
      b.add(K.rbox(1.46, .018, .15, .005, 1), M.satin(0xa8743e), [0, SY - .009, ZS]); for (const x of [-.7, .7]) b.add(K.rbox(.022, SY - .02, .13, .004, 1), M.satin(0x8a5a30), [x, SY / 2 - .01, ZS]);
      const things = L.map((q, i) => { const g = AQ.thing(root, q[0]); g.position.set(sx(i), SY, ZS + .01); return g; }), tags = L.map((_, i) => AQ.tag(root, [sx(i), SY - .052, ZS + .083], .166, .086, 300, -.3)), xm = M.satin(0xd8202c), xs = L.map((_, i) => { const g = new T.Group(); for (const k of [-1, 1]) g.add(K.mesh(K.rbox(.125, .015, .01, .004, 1), xm, null, [0, 0, k * .75], false)); g.position.set(sx(i), SY + .046, ZS + .075); root.add(g); return g; });
      /* stand with an axle */
      b.add(K.rbox(.2, .014, .2, .005, 1), M.satin(0x5e3a1c), [BX, .007, PZ]); for (const k of [-1, 1]) b.add(K.rbox(.032, PY + .012, .014, .005, 1), M.satin(0x6e4422), [BX, PY / 2, PZ + k * .118]); b.add(K.zcyl(.008, .008, .262, 14), M.steel(), [BX, PY, PZ]);
      const box = AQ.box(root), dial = AQ.dial(root), mag = AQ.magnet(root), waves = AQ.waves(root, 1); dial.position.set(SX, 0, SZ); mag.scale.setScalar(1.35); b.add(K.cyl(.09, .09, .006, 30), M.matte(0xe8c468), [HOME[0], .003, HOME[2]]);
      const blank = () => ({ m: '', s: '', g: '', w: '' }), none = () => L.map(() => false); let r = 0, c = blank(), out = none(), msg = null, held = null, hx = [0, 0], act = null, pos = 0, run = 0, still = 0, wave = null, was, used = {}; const o = {};
      const auto = () => !!(s.P && s.P.d), who = () => auto() ? DEMO[s.P.d] : inside(r), q = () => L[who()], calm = () => { act = null; wave = null; pos = 0; run = still = 0; };
      /* Auto: everything follows from the time */
      const film = () => { const d = s.P.d, t = s.done ? 99 : s.t, e = (a, z) => LAB.ease(t, a, z), R = { a: 0, mag: 0, weigh: 0, c: blank(), out: none(), w: null }, tr = BOX.truth(who()); if (d === 1) { R.a = 10 * e(.4, 1) + 18 * e(2.4, 3.2) - 28 * e(5.2, 5.9); if (t > 3.3) { R.c.m = tr.m; R.c.s = tr.s; } R.w = [3.3, -1]; } else if (d === 2) { R.mag = e(.3, 1) - e(2.2, 2.8); if (t > 1) R.c.g = tr.g; R.w = [1, 0]; R.weigh = e(3, 3.8) - e(5.4, 6.1); if (t > 4) R.c.w = tr.w; } else { const n = Math.floor(Math.max(0, t - .3) / 1.7), K0 = ['m', 's', 'g']; for (let i = 0; i < 3; i++) if (n >= i) R.c[K0[i]] = tr[K0[i]]; if (t < .3) R.c = blank(); let j = 0; const seq = ['m', 's', 'g'].map((k, i) => L.map((_, x) => x).filter(x => BOX.val[k](L[x]) !== tr[k] && !['m', 's', 'g'].slice(0, i).some(z => BOX.val[z](L[x]) !== tr[z]))); seq.forEach((S, i) => S.forEach((x, k) => { if (t > .9 + i * 1.7 + k * .18) R.out[x] = true; j++; })); } return R; };
      const clue = () => auto() ? film().c : c, gone = () => auto() ? film().out : out, shelf = () => L.filter((_, i) => !gone()[i]).length, nLeft = () => shelf() + (shelf() === 1 ? ' thing is left' : ' things are left');
      const change = () => { LAB.app.playing = false; msg = null; s.nudge = false; if (s.t || s.done) s.reset(); }, tell = () => { if (LAB.app.sim && LAB.app.sim.sync) LAB.app.syncUI(); };
      const ends = k => [(k > 0 ? 1 : -1) * .2 * Math.cos((o.a || 0) * DEG) + box.position.x, box.position.y + (k > 0 ? 1 : -1) * .2 * Math.sin((o.a || 0) * DEG) + .03, PZ + .12];
      const got = k => { const v = BOX.truth(who())[k]; c[k] = v; used[k] = 1; return v; }, sound = () => { const v = got('s'); return v === 'n' ? '' : `“${BANG[v].replace('!', '')}”`; };
      const hit = side => { pos = side; run = 0; const v = got('m'), w = sound(); wave = { t: 0, side, txt: BANG[c.s], p: ends(side) }; msg = v === 'r' ? ['It rolls!', `It starts at a gentle tilt and hits the end: ${w}.`] : ['It slides!', `It starts only when the box is steep. It hits the end: ${w}.`]; tell(); };
      const shaken = () => { const w = sound(), v = c.s; wave = { t: 0, side: 1, txt: v === 'n' ? 'no sound' : BANG[v], p: [box.position.x, box.position.y + .1, PZ + .12] }; msg = v === 'n' ? ['You shake it: no sound', 'Nothing hits the walls. Strange!'] : [`It goes ${w}`, v === 'c' ? 'A bright, hard sound: like metal or glass.' : v === 'k' ? 'A hard knock: like wood or stone.' : 'A dull, soft sound: like rubber.']; tell(); };
      const pulled = () => { const v = got('g'); wave = { t: 0, side: 0, txt: v === 'y' ? 'tack!' : '', p: [box.position.x, box.position.y + .1, PZ + .12] }; msg = v === 'y' ? ['The magnet pulls!', 'Something jumps up to the lid. So there is iron or steel in the box.'] : ['The magnet pulls nothing', 'So no iron key and no steel ball.']; tell(); };
      const weighed = () => { const v = got('w'); msg = v === 'h' ? ['Much heavier than empty', 'The pointer stands far past the green mark.'] : v === 'l' ? ['A little heavier than empty', 'The pointer stands just past the green mark.'] : ['As heavy as an empty box', 'The pointer stands exactly on the green mark.']; tell(); };
      const start = k => { calm(); s.P.a = 0; act = { k, t: 0 }; used[k] = 1; }, toggle = i => { change(); s.P.i = i + 1; out[i] = !out[i]; used.x = 1; msg = out[i] ? [`Crossed out: ${L[i][1]}`, `${cap(nLeft())}. Tap it again to bring it back.`] : [`Back again: ${L[i][1]}`, `${cap(nLeft())}.`]; };
      const DUR = { shake: 1.5, mag: 2.5, weigh: 3 }, thingAt = i => [sx(i), SY + .035, ZS + .04], magAt = () => held && held.mag ? [hx[0], hx[1], PZ] : null;
      const grip = () => { const p = LAB.pt, H = [ends(-1), ends(1)], h = p.nearest(H, 26), m = p.px([HOME[0], .05, HOME[2]]); if (m < 34) return { mag: 1 }; if (h >= 0) return { end: h ? 1 : -1 }; const f = p.onZ(PZ + .1); if (f && Math.abs(f.x - box.position.x) < .2 && Math.abs(f.y - box.position.y) < .09) return { box: 1 }; return null; };
      return {
        tmax: 1.4, clock: () => s.done ? 'checked' : auto() ? 'watching' : s.t ? 'comparing' : 'your turn',
        fresh() { s.seen = 0; s.nudge = false; msg = null; if (was !== s.P.d) { was = s.P.d; c = blank(); out = none(); calm(); held = null; } s.tmax = auto() ? 6.4 : 1.4; }, clear() { c = blank(); out = none(); calm(); s.P.a = 0; s.rows.length = 0; }, ready: () => { msg = null; return auto() || BOX.KEY.some(k => c[k]) && out.some(Boolean); },
        after() { if (!auto() && s.done) LAB.once(s, () => { const j = BOX.judge(c, out), n = BOX.KEY.filter(k => c[k]).length; return ['box ' + (r + 1), n + (n === 1 ? ' clue' : ' clues'), j.k === 'ok' ? L[j.F[0]][1] : shelf() + ' left']; }); },
        onParam(k) { change(); if (k === 'i') msg = [cap(L[s.P.i - 1][1]), out[s.P.i - 1] ? 'It is crossed out. Press Cross out to bring it back.' : 'Does it fit your clues? If not, press Cross out.']; else { act = null; still = 0; used.a = 1; } },
        action(k, v) { change(); if (v === 'out') toggle(s.P.i - 1); else if (v === 'new') { r++; c = blank(); out = none(); calm(); s.P.a = 0; msg = [`Box ${r + 1}`, 'Another box, another secret. Ask it!']; } else start(v); return 'stop'; },
        ease(dt) {
          const e = dt > 1 ? .05 : Math.min(.08, dt), m = LAB.moving; LAB.moving = false; let go = false; if (wave) { wave.t += e; go = true; if (wave.t > 1.5) wave = null; } if (auto() || s.t && !s.done) return go || m && (!LAB.app.playing || !!s.done);
          if (act) { const a = act, t0 = a.t; a.t += e; go = true; const at = { shake: .7, mag: .75, weigh: 1.1 }[a.k]; if (t0 < at && a.t >= at) ({ shake: shaken, mag: pulled, weigh: weighed })[a.k](); if (a.t > DUR[a.k]) act = null; }
          const A = o.a || 0, lim = q()[7], want = A >= lim ? -1 : A <= -lim ? 1 : 0; if (want && want !== pos && !act) { run += e; go = true; if (run > .32) hit(want); } else run = 0;
          if (q()[0] === 'nothing' && Math.abs(A) > AMAX - 2 && !act && !c.m) { still += e; go = true; if (still > .5) { got('m'); msg = ['Nothing moves', 'Not even when the box is very steep. Strange!']; tell(); } } return go || m;
        },
        at: { BOX, who, r: () => r, c: () => c, out: () => out, thing: thingAt, end: ends, box: () => [box.position.x, box.position.y, PZ + .1], scale: () => [SX, .3, PZ + .1], mag: () => [HOME[0], .05, HOME[2]], lid: () => [BX, PY + .15, PZ] },
        touch: {
          get y() { return LAB.pt.y; }, grab(p, test) { const g = grip(); if (test || !g) return !!g; change(); calm(); const f = LAB.pt.onZ(g.mag ? PZ : PZ + .1); held = g; if (g.box) { g.off = [f.x - box.position.x, f.y - box.position.y]; g.turn = { x: f.x, d: 0, n: 0 }; hx = [box.position.x, box.position.y]; } else if (g.mag) hx = [HOME[0], .1]; return true; },
          move() {
            const h = held; if (!h) return; const f = LAB.pt.onZ(h.mag ? PZ : PZ + .1); if (!f) return; if (!h.go) { h.go = 1; change(); }
            if (h.end) { const v = Math.atan2(f.y - PY - .0, Math.max(.06, h.end * (f.x - BX))) / DEG; s.P.a = Math.round(Math.max(0, Math.min(AMAX, v))) * h.end; used.a = 1; }
            else if (h.box) { hx = [Math.max(-.46, Math.min(.46, f.x - h.off[0])), Math.max(.085, Math.min(.42, f.y - h.off[1]))]; const t = h.turn, d = f.x - t.x; if (Math.sign(d) !== t.d && Math.abs(d) > .035) { t.d = Math.sign(d); t.n++; t.x = f.x; } else if (Math.sign(d) === t.d) t.x = f.x; if (t.n > 2 && !h.did) { h.did = 1; used.shake = 1; shaken(); } }
            else { hx = [Math.max(-.6, Math.min(.6, f.x)), Math.max(.03, Math.min(.5, f.y))]; if (!h.did && Math.abs(hx[0] - BX) < .2 && hx[1] < PY + .2 && hx[1] > PY - .05) { h.did = 1; used.mag = 1; pulled(); } }
          },
          up(moved) {
            const h = held; held = null; if (!h) return; if (!moved || !h.go) { change(); msg = h.mag ? ['A strong magnet', 'Drag it onto the box.'] : h.end ? ['A red handle', 'Drag it up slowly. The box tilts.'] : ['The closed box', 'Drag it to and fro to shake it, or drag it onto the scale.']; return; }
            if (h.end) { s.P.a = 0; if (!c.m && !msg) msg = ['Nothing moved yet', 'Lift the handle higher and hold it for a moment.']; } else if (h.box) { o.x = hx[0]; o.y = hx[1]; if (hx[0] < -.2) { act = { k: 'weigh', t: .8 }; used.weigh = 1; o.x = hx[0]; } else if (!h.did) msg = ['The box is back', 'To shake it, move it quickly to and fro. To weigh it, drop it on the scale.']; } else { o.mx = hx[0]; o.my = hx[1]; if (!h.did) msg = ['The magnet is back', 'Hold it to the lid of the box.']; }
          },
          tap() { const i = LAB.pt.nearest(L.map((_, j) => thingAt(j)), 30); if (i >= 0) { toggle(i); return; } const j = LAB.pt.nearest(tags.map(t => t.position), 22); if (j >= 0) toggle(j); }
        },
        sync() {
          const A = auto(), R = A ? film() : null, G = gone(), J = s.done && !A ? BOX.judge(c, out) : null, CL = clue(); box.paint(COL[(A ? s.P.d + 4 : r) % COL.length]);
          o.a = A ? R.a : LAB.glide(o, 'a', s.P.a, .2); let bx = BX, by = PY, rz = o.a, g = 150, sh = 0;
          if (A) { const u = R.weigh; bx = BX + (SX - BX) * u; by = PY + (.255 - PY) * u + .12 * Math.sin(Math.PI * u); if (u > .97) g = 150 + q()[6]; else g = 0; }
          else if (held && held.box) { bx = hx[0]; by = hx[1]; o.x = bx; o.y = by; g = 0; }
          else if (act && act.k === 'weigh') { const t = act.t, u = LAB.ease(t, 0, .7) - LAB.ease(t, 2.3, 2.9), w = t > .8 && t < 2.3; bx = o.x = w ? LAB.glide(o, 'x', SX, .001) : BX + (SX - BX) * u; by = o.y = w ? LAB.glide(o, 'y', .255, .001) : PY + (.255 - PY) * u + .1 * Math.sin(Math.PI * u); g = w && Math.abs(bx - SX) < .05 ? 150 + q()[6] : 0; }
          else { bx = LAB.glide(o, 'x', BX, .001); by = LAB.glide(o, 'y', PY, .001); g = 0; if (act && act.k === 'shake') { sh = Math.sin(act.t * 21) * Math.min(1, act.t * 5) * LAB.ease(DUR.shake - act.t, 0, .3); bx += .07 * sh; rz += 5 * sh; } }
          const jump = wave && wave.txt === 'tack!' ? Math.max(0, .012 * Math.sin(Math.PI * Math.min(1, wave.t * 5))) : 0; box.position.set(bx, by + jump, PZ); box.rotation.z = rz * DEG; dial.show(A ? g : LAB.glide(o, 'g', g, .5));
          /* magnet */
          const lid = [BX, PY + .155, PZ]; let mp = [HOME[0], HOME[1], HOME[2]], up = 0; if (A) up = R.mag; else if (act && act.k === 'mag') up = LAB.ease(act.t, 0, .7) - LAB.ease(act.t, 1.8, 2.4); if (up) mp = mp.map((v, i) => v + (lid[i] - v) * up + (i === 1 ? .12 * Math.sin(Math.PI * up) : 0)); if (held && held.mag) { const on = held.did && c.g === 'y' && Math.abs(hx[0] - BX) < .2 && hx[1] < PY + .24; mp = [hx[0], on ? PY + .155 : Math.max(hx[1], Math.abs(hx[0] - BX) < .24 ? PY + .155 : .06), PZ]; up = 1; [o.mx, o.my, o.mz] = mp; o.mu = 1; } else if (!A) { const k = up || act && act.k === 'mag'; if (k) { [o.mx, o.my, o.mz] = mp; o.mu = up; } else { mp = [LAB.glide(o, 'mx', mp[0], .001), LAB.glide(o, 'my', mp[1], .001), LAB.glide(o, 'mz', mp[2], .001)]; up = LAB.glide(o, 'mu', 0, .005); } } mag.position.set(...mp); mag.rotation.set(-HP * (1 - up), 0, -HP * up, 'XYZ');
          if (A && R.w) { const t = (s.done ? 99 : s.t) - R.w[0]; waves.put(0, R.w[1] ? [BX - .2, PY - .08, PZ + .12] : [BX, PY + .1, PZ + .12], t / .9); } else if (wave) waves.put(0, wave.p, wave.txt && wave.txt !== 'no sound' ? wave.t / .9 : 0); else waves.put(0, [0, 0, 0], 0);
          L.forEach((z, i) => { const x = G[i], f = !J || J.k === 'none' ? '' : J.F.includes(i) ? x ? 'over' : 'fit' : x ? '' : 'bad', on = !A && s.P.i - 1 === i && used.x; xs[i].visible = x; const k = A ? x ? .72 : 1 : LAB.glide(o, 'k' + i, x ? .72 : 1, .01); things[i].scale.setScalar(k); tags[i].put(z[2], f === 'over' ? '#c86a10' : f === 'bad' ? '#b02a24' : f === 'fit' ? '#157a3c' : x ? '#7c868e' : '#123a5c', x && !f ? '#dfe4e8' : '#ffffff'); });
        },
        read() {
          const A = auto(), cl = clue(), d = s.done; let v;
          if (A) v = s.P.d === 1 ? cl.m ? ['equation', 'It slides and goes “knock”', 'It started only when the box was steep. A ball would roll off at once.'] : ['equation', 'A gentle tilt: nothing yet', 'Is something in there? Tilt it more.'] : s.P.d === 2 ? cl.w ? ['equation', 'A little heavier than empty', 'The pointer stands just past the green mark.'] : cl.g ? ['equation', 'The magnet pulls!', 'So there is iron or steel in the box.'] : ['equation', 'Is it made of iron?', 'The magnet can tell.'] : d || shelf() === 1 ? ['equation rest', 'Only the steel ball is left', 'Press Manual. Your first box holds something else!'] : ['equation', nLeft(), 'It rolls, it clinks, the magnet pulls it: each clue rules something out.'];
          else if (msg && !s.t) v = ['equation', ...msg]; else if (s.nudge) v = BOX.KEY.some(k => c[k]) ? ['equation', 'Nothing is crossed out yet', 'Look at your clues. Tap the things on the shelf that do not fit.'] : ['equation', 'Ask the box first', 'You have no clue yet. Lift a red handle slowly.'];
          else if (d) v = BOX.judge(c, out).v; else if (s.t) v = ['equation', 'Comparing ...', 'Does every thing on the shelf fit your clues?'];
          else if (s.P.a || Math.abs(o.a || 0) > 2) v = Math.abs(s.P.a) < 14 ? ['equation', 'A gentle tilt', 'A ball rolls down at once. Other things need a steep tilt.'] : ['equation', 'A steep tilt', 'Hold it. Still nothing? Tilt it as far as it goes, then the other way.'];
          else { const n = BOX.KEY.filter(k => c[k]).length; v = !n ? ['equation', 'What is in the box?', 'It stays closed. Lift a red handle slowly and feel what happens.'] : ['equation', `${n} of 4 clues, ${shelf()} ${shelf() === 1 ? 'thing' : 'things'} left`, 'Tap the things that do not fit. Or ask the box again.']; }
          const W = k => cl[k] ? WORD[k][cl[k]] : '?'; return { r: { m: W('m'), s: W('s'), g: W('g'), w: W('w') }, verdict: v, table: LAB.rec(s, ['Box', 'Clues', 'Result'], 'Check one') };
        },
        labels: [{ cls: 'amber', text: () => !auto() && !used.a && !held && !s.t && !s.done ? 'lift me' : '', at: v => v.set(...ends(1)), pr: 5, lift: 12 }, { cls: 'cyan', text: () => { if (auto()) { const t = s.t, R = film(); return R.w && !s.done && t > R.w[0] && t < R.w[0] + 1.3 ? R.w[1] ? 'knock!' : 'tack!' : ''; } return wave && wave.txt ? wave.txt : ''; }, at: v => { if (auto()) { const R = film(); v.set(...(R.w && R.w[1] ? [BX - .2, PY - .02, PZ + .12] : [BX + .12, PY + .1, PZ + .12])); } else v.set(...(wave ? wave.p : [0, 0, 0])); }, pr: 6, lift: 10 }, { cls: 'net', text: () => !auto() && used.m && !used.x && !held && !s.t && !s.done && BOX.KEY.some(k => c[k]) ? 'tap what does not fit' : '', at: v => v.set(0, SY + .1, ZS), pr: 4, lift: 8 }]
      };
    }
  });
})();

/* ===== tabs/2-tracks-in-the-mud ===== */
(function () {
  const K = LAB.kit, M = K.mat, P = LAB.pick, T = THREE, HP = Math.PI / 2, AQ = LAB.aq, U = AQ.MUD, rnd = LAB.rnd, MZ = -.04, CW = 1300, CH = 500, EL = -.733;
  const NAME = { dog: 'dog', hen: 'hen', cycle: 'cycle', child: 'child' }, WHO = { dog: 'the dog', hen: 'the hen', cycle: 'the cycle', child: 'the child' }, MARK = { dog: 'four-toed mark', hen: 'thin-toed mark', cycle: 'long line', child: 'shoe mark' }, cap = t => t[0].toUpperCase() + t.slice(1);
  const LOOK = { dog: ['Round marks with four toes', 'A big pad, and four small toes in front of it.', 'four toes'], hen: ['Marks with thin toes', 'Three long toes in front and one short toe behind.', 'thin toes'], cycle: ['A long line', 'It has a pattern that comes again and again.', 'a long line'], child: ['Shoe marks', 'A sole and a heel, left and right in turn.', 'shoe marks'], pud: ['A puddle', 'It is full of water. You see no marks in it.', 'water'], mud: ['Soft mud', 'No marks here. Move the lens on.', 'mud'], x: ['Two tracks cross here', 'One mark is whole, the other one is cut. The whole mark came later.', 'a crossing'] };
  /* Cards of mud m: [text, short text, seen?, reason]. Each "I see" card is true for this mud */
  const cards = m => {
    const C = U.compare(m, m.order), on = C.some(q => q.top === 'cycle'), kid = m.kinds.includes('child'), see = [], gs = [], sh = { dog: ['One track has four small toes and a pad.', 'four toes'], hen: ['One track has three long, thin toes in front.', 'thin toes'], cycle: ['One track is a long line with a pattern.', 'long line'], child: ['One track has a sole and a heel, again and again.', 'sole and heel'] };
    if (kid) see.push(['The shoe marks stop at the puddle and go on after it.', 'stop, go on', true, 'Look at the puddle with the lens. You can see it.']); see.push(m.kinds.includes('cycle') ? on ? ['The long line cuts through another mark.', 'line cuts mark', true, 'Look at the crossings with the lens. You can see it.'] : ['Other marks lie on top of the long line.', 'marks on line', true, 'Look at the crossings with the lens. You can see it.'] : ['The tracks cross each other.', 'tracks cross', true, 'Look with the lens. You can see it.']); for (const k of m.kinds) if (k !== 'child') see.push([...sh[k], true, 'Look with the lens. You can see it in the mud.']); if (kid) see.push([...sh.child, true, 'Look with the lens. You can see it in the mud.']);
    if (kid) gs.push(['A child jumped over the puddle.', 'child jumped', false, 'Nobody saw the jump. You see only marks on both sides.']); gs.push(['It rained in the night.', 'rain', false, 'You see wet mud. But a water pipe can make mud, too.']); if (m.kinds.includes('dog')) gs.push(['The dog was hungry.', 'hungry dog', false, 'You see its marks, but not how it felt.']); if (m.kinds.includes('hen')) gs.push(['The hen was looking for food.', 'hen and food', false, 'You see its marks, but not what it wanted.']); if (m.kinds.includes('cycle')) gs.push(['Somebody rode to the market.', 'to the market', false, 'The line does not tell you where the rider wanted to go.']);
    const n = [3, 4, 2][m.r % 3], L = [...see.slice(0, n), ...gs.slice(0, 6 - n)]; return L.map((q, i) => [rnd(m.r * 11 + i, 31), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  };
  const wrap = (t, n = 19) => { const W = t.split(' '), L = ['']; for (const w of W) { if ((L[L.length - 1] + ' ' + w).trim().length > n) L.push(w); else L[L.length - 1] = (L[L.length - 1] + ' ' + w).trim(); } return L.join('\n'); }, nc = n => n + (n === 1 ? ' card' : ' cards');
  const judgeC = (L, at) => { const ok = L.filter((q, i) => at[i] === (q[2] ? 'see' : 'guess')).length, w = L.findIndex((q, i) => at[i] !== (q[2] ? 'see' : 'guess')), n = L.filter(q => q[2]).length; if (w < 0) return ['equation rest', `All 6 right: ${n} seen, ${6 - n} guessed`, 'A guess is not bad. But it needs a test! Now choose the job “Story”.']; const q = L[w]; return ['equation', `Right cards: ${ok} of 6`, `“${q[0].replace(/\.$/, '')}”: ${q[3]}`]; };
  const judgeS = (m, L) => { const C = U.compare(m, L), n = C.filter(q => q.ok).length; if (n === 3) return ['equation rest', 'Your story fits the mud!', `First came ${WHO[L[0]]}, then ${WHO[L[1]]}, last ${WHO[L[2]]}. ${m.hole ? 'And the puddle? The shoe marks look like a jump!' : 'Nobody saw it, but all the marks fit.'}`]; const q = C.find(x => !x.ok), lo = q.pair.find(k => k !== q.top); return ['equation', `Crossings that fit: ${n} of 3`, `Red ring: in the real mud the ${MARK[q.top]} lies on the ${MARK[lo]}. So who came later there?`]; };
  const SX = [-.43, 0, .43], SZ = .43, LY = .11, SY = .034, CY = .125, LR = .125, HOME = [-.02, .11, -.09], TW = 2.1, MATX = .455, MATW = .325;
  LAB.act({
    nav: 'Tracks in the mud', title: 'What happened here?', startLabel: 'Check', hold: 3.4, keep: 6, cam: { target: [0, .02, .195], dir: [0, .9, 1], w: 1.36, wNarrow: 1.34, h: .66 },
    explain: 'The lane is soft and wet. In the morning it is full of marks. What do you really see, and what do you only guess? Then find out who came first.',
    params: [{ key: 'job', type: 'choice', label: 'My job', def: 'c', options: P(['c', 'Cards'], ['s', 'Story']) }, { key: 'kc', type: 'pad', label: 'Drag the card, or press', show: s => s.P.job !== 's', options: P(['see', 'I see'], ['guess', 'I guess'], ['back', 'Take back'], ['new', 'New mud']) }, { key: 'ks', type: 'pad', label: 'Drag the walkers, or press', show: s => s.P.job === 's', options: P(['12', 'Swap 1 and 2'], ['23', 'Swap 2 and 3'], ['lens', 'Move the lens'], ['new', 'New mud']) }],
    reads: [{ k: 'l', label: 'Under the lens', c: 'cyan' }, { k: 'n', label: 'Cards laid' }, { k: 'c', label: 'Cards right', c: 'amber' }, { k: 'x', label: 'Crossings right', c: 'net' }], table: true,
    steps: ['Drag the lens over the marks and look closely.', 'Cards: drag each card to “I see” or to “I guess”. Press Check.', 'Story: who came first? Look where two tracks cross. The whole mark came later.', 'Drag the walkers into the right order. Press Check.'],
    remember: ['An observation is what you see, hear, feel, smell or measure.', 'A guess is what you think is the reason.', 'A guess needs a test or a closer look.', 'If the test does not fit your guess, guess again.'],
    auto: [{ set: { d: 1, job: 'c' }, say: 'Can you see it in the mud, or do you only guess it?' }, { set: { d: 2, job: 's' }, say: 'Where two tracks cross, look closely.' }, { set: { d: 3, job: 's' }, say: 'The walkers go in your order. Does it look like the real mud?' }],
    note: 'The marks are drawn larger than real feet.', start: { d: '', job: 'c' },
    make(s, { root, b }) {
      const cv = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return { c, g: c.getContext('2d'), t }; }, real = cv(), mine = cv(), field = [real, mine].map(q => { const m = new T.Mesh(new T.PlaneGeometry(U.W, U.D).rotateX(-HP), new T.MeshStandardMaterial({ map: q.t, roughness: .72, envMapIntensity: .25 })); m.position.set(0, .008, MZ); m.receiveShadow = true; root.add(m); return m; });
      b.add(K.rbox(U.W + .05, .012, .022, .004, 1), M.matte(0x7a5432), [0, .004, MZ - U.D / 2 - .008]);
      const walk = Object.fromEntries(U.KIND.map(k => [k, AQ.walker(root, k, { dog: .2, hen: .17, cycle: .185, child: .185 }[k])])), pads = SX.map((x, i) => { const q = K.mesh(K.cyl(.115, .115, .006, 36), M.matte([0x2f8f6a, 0xd8a02c, 0xb8485a][i]), [x, SY, SZ]); root.add(q); return q; }), slots = SX.map((x, i) => { return AQ.tag(root, [x, SY + .03, SZ + .08], .21, .055, 260, EL); });
      const rings = [0, 1, 2].map(() => { const m = K.mesh(new T.TorusGeometry(.078, .006, 8, 44).rotateX(HP), new T.MeshBasicMaterial({ color: 0x20b050, toneMapped: false }), null, null, false); root.add(m); return m; }), big = AQ.tag(root, [0, CY, SZ + .02], .55, .2, 620, EL), under = AQ.tag(root, [0, CY - .01, SZ + .018], .55, .2, 620, EL);
      const mats = [-1, 1].map(k => { const m = K.screen(MATW, .215, 460); m.userData.board = undefined; m.position.set(k * MATX, CY, SZ + .02); m.rotation.x = EL; root.add(m); m.list = (title, bg, L) => m.set(title + JSON.stringify(L), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffffff'; c.font = `800 ${H * (L.length ? .21 : .27)}px system-ui,sans-serif`; c.fillText(title, W / 2, L.length ? H * .13 : H * .5); const h = Math.min(.19, .76 / Math.max(1, L.length)) * H; L.forEach(([t, f], i) => { const y = H * .25 + i * h; c.fillStyle = f === 'y' ? '#bdf0c8' : f === 'n' ? '#ffb4a8' : '#fff8e6'; c.fillRect(W * .04, y, W * .92, h * .88); c.fillStyle = f === 'n' ? '#8a1410' : '#1c2a38'; let z = h * .72; c.font = `700 ${z}px system-ui,sans-serif`; const tx = (f === 'y' ? '✓ ' : f === 'n' ? '✗ ' : '') + t, w = c.measureText(tx).width; if (w > W * .88) c.font = `700 ${z * W * .88 / w}px system-ui,sans-serif`; c.fillText(tx, W / 2, y + h * .48); }); }); return m; });
      /* lens: a disc that shows the real mud twice as large */
      const lens = new T.Group(), dg = new T.CircleGeometry(LR, 40), disc = new T.Mesh(dg, new T.MeshBasicMaterial({ map: real.t, toneMapped: false })), base = dg.attributes.position.array.slice(), uv = dg.attributes.uv; lens.add(disc, K.mesh(new T.TorusGeometry(LR + .004, .009, 10, 46), M.satin(0xe0a020), [0, 0, .003]), K.mesh(K.cyl(.011, .015, .12, 12), M.satin(0x7a3a1c), [(LR + .062) * .707, (LR + .062) * .707, 0], [0, 0, -Math.PI / 4])); lens.rotation.x = EL; root.add(lens);
      const view = (x, z) => { const q = [x, z].join(); if (q === view.k) return; view.k = q; for (let i = 0; i < uv.count; i++) { const mx = x + base[i * 3] / 2, mz = z - base[i * 3 + 1] / 2 * 1.2; uv.setXY(i, Math.max(.002, Math.min(.998, mx / U.W + .5)), Math.max(.002, Math.min(.998, .5 - (mz - MZ) / U.D))); } uv.needsUpdate = true; }; view.k = '';
      let r = 0, m, L, at, ord, moved, hist, hx = [0, 0], held = null, msg = null, was, used = {}, lp = HOME.slice(), drawn = { key: '', i: 0, s: -1 }, seenAll = false; const o = {};
      const load = n => { m = U.round(n); L = cards(m); at = L.map(() => ''); ord = m.start.slice(); moved = false; hist = []; U.paint(real.g, CW, CH, m, m.order); real.t.needsUpdate = true; drawn.key = ''; lp = HOME.slice(); };
      load(0);
      const auto = () => !!(s.P && s.P.d), job = () => s.P ? s.P.job : 'c', pile = () => at.findIndex(q => !q), nl = () => at.filter(Boolean).length, story = () => job() === 's', film = () => story() && (!auto() || s.P.d === 3) && (s.t > 0 || s.done), rightOne = i => at[i] === (L[i][2] ? 'see' : 'guess');
      const change = () => { const bad = s.done && !auto() && !story(); LAB.app.playing = false; msg = null; s.nudge = false; if (bad) { const w = L.map((_, i) => i).filter(i => at[i] && !rightOne(i)); w.forEach(i => { at[i] = ''; hist = hist.filter(x => x !== i); }); if (w.length) msg = [`${nc(w.length)} came back`, 'Look at the mud again, then lay ' + (w.length === 1 ? 'it' : 'them') + ' on the other side.']; } if (s.t || s.done) { const q = msg; s.reset(); msg = q; } };
      const lay = w => { change(); const i = pile(); if (i < 0) { msg = ['All cards are laid', 'Press Check, or take a card back.']; return; } at[i] = w; hist.push(i); used.c = 1; msg = null; }, back = w => { change(); const H = w ? hist.filter(i => at[i] === w) : hist, i = H[H.length - 1]; if (i === undefined) { msg = ['Nothing to take back', w ? 'No card lies here yet.' : 'You have not laid a card yet.']; return; } at[i] = ''; hist = hist.filter(x => x !== i); msg = ['Taken back', `“${L[i][0].replace(/\.$/, '')}”`]; };
      const swap = (i, j) => { change(); moved = true; used.s = 1;[ord[i], ord[j]] = [ord[j], ord[i]]; msg = [`First ${WHO[ord[0]]}`, `Then ${WHO[ord[1]]}, last ${WHO[ord[2]]}. Look at the crossings, then press Check.`]; };
      const wrongX = () => s.done && story() && !auto() ? U.compare(m, ord).find(q => !q.ok) : null, mudPt = p => { const c = LAB.engine.controls.object.position, d = [p[0] - c.x, p[1] - c.y, p[2] - c.z], t = (.008 - p[1]) / d[1]; return [p[0] + d[0] * t, p[2] + d[2] * t]; };
      const under2 = (x, z) => { const X = U.PAIR.map(q => U.meet(...q)).find(q => Math.hypot(q[0] * m.flip - x, q[1] - (z - MZ)) < .055); if (X) return 'x'; if (m.hole && Math.hypot((x - m.hole[0] * m.flip) / U.PUD[0], (z - MZ - m.hole[1]) / U.PUD[1]) < 1) return 'pud'; let best = 'mud', d = .05; for (const l of 'ABC') { const [p, q] = U.LINE[l], fx = x * m.flip, zz = z - MZ, n = Math.hypot(q[0] - p[0], q[1] - p[1]), e = Math.abs((q[0] - p[0]) * (zz - p[1]) - (q[1] - p[1]) * (fx - p[0])) / n; if (e < d) { d = e; best = m.lane[l]; } } return best; };
      const order = () => auto() ? m.start : ord, tk = i => [SX[i], SY + .06, SZ], spots = () => [...U.PAIR.map(q => { const p = U.meet(...q); return [p[0] * m.flip, p[1]]; }), ...(m.hole ? [[m.hole[0] * m.flip, m.hole[1]]] : [])], tell = k => { msg = LOOK[k].slice(0, 2); };
      const pass = (k, v) => { const g = walk[k], l = U.laneOf(m, k), n = U.len(l), x = -.1 + v * (n + .2), [px, pz] = U.at(l, x), [p, q] = U.LINE[l]; g.visible = v < 1; g.position.set(px * m.flip, .01, pz + MZ); g.rotation.y = -Math.atan2(q[1] - p[1], (q[0] - p[0]) * m.flip); g.go(x); if (g.jump) { let u = 0; if (m.hole) { const S = U.steps(k, l, m.hole), P2 = S.filter(e => e.pair); if (P2.length === 2) u = Math.max(0, Math.min(1, (x - P2[0].s) / (P2[1].s - P2[0].s))); } if (u > 0 && u < 1) g.jump(u); else g.children[0].position.y = 0; } return x; };
      const draw = (Ord, i, x) => { const key = m.r + Ord.join(); if (drawn.key !== key || i < drawn.i || i === drawn.i && x < drawn.s - 1e-6) { U.ground(mine.g, CW, CH, m); drawn = { key, i: 0, s: -1 }; mine.t.needsUpdate = true; } while (drawn.i < i) { U.trail(mine.g, CW, CH, m, Ord[drawn.i], drawn.s, 9); drawn.i++; drawn.s = -1; mine.t.needsUpdate = true; } if (i < 3 && x > drawn.s) { U.trail(mine.g, CW, CH, m, Ord[i], drawn.s, x); drawn.s = x; mine.t.needsUpdate = true; } };
      return {
        tmax: 1.4, clock: () => s.done ? 'checked' : auto() ? 'watching' : s.t ? story() ? 'your story' : 'checking' : 'your turn',
        fresh() { s.seen = 0; s.nudge = false; msg = null; if (was !== s.P.d) { was = s.P.d; r = was ? 5 : 0; load(r); held = null; } drawn.key = ''; s.tmax = story() && (!auto() || s.P.d === 3) ? 3 * TW + .5 : auto() ? 5.4 : 1.4; }, clear() { at = L.map(() => ''); ord = m.start.slice(); moved = false; hist = []; lp = HOME.slice(); s.rows.length = 0; }, ready: () => { msg = null; return auto() || (story() ? moved : pile() < 0); },
        after() { if (!auto() && s.done) LAB.once(s, () => story() ? ['story', 'mud ' + (r + 1), U.compare(m, ord).filter(q => q.ok).length + ' of 3'] : ['cards', 'mud ' + (r + 1), L.filter((_, i) => rightOne(i)).length + ' of 6']); },
        onParam() { change(); msg = null; if (s.t || s.done) s.reset(); s.tmax = story() ? 3 * TW + .5 : 1.4; },
        action(k, v) { if (v === 'new') { change(); r++; load(r); msg = ['Another morning, another mud', 'Look again: who was here this time?']; } else if (v === 'see' || v === 'guess') lay(v); else if (v === 'back') back(); else if (v === '12') swap(0, 1); else if (v === '23') swap(1, 2); else { change(); const S = spots(), i = (used.i === undefined ? -1 : used.i) + 1; used.i = i % S.length; const q = S[used.i], c = LAB.engine.controls.object.position, t = (LY - .008) / (c.y - .008); used.l = 1; lp = [q[0] + (c.x - q[0]) * t, LY, q[1] + MZ + (c.z - q[1] - MZ) * t]; tell(under2(q[0], q[1] + MZ)); } return 'stop'; },
        at: { lens: () => lp.slice(), spot: i => { const q = spots()[i], c = LAB.engine.controls.object.position, t = (LY - .008) / (c.y - .008); return [q[0] + (c.x - q[0]) * t, LY, q[1] + MZ + (c.z - q[1] - MZ) * t]; }, card: () => [0, CY, SZ + .02], mat: k => [k * MATX, CY, SZ + .02], token: tk, mud: () => m, cards: () => L, laid: () => at, order: () => ord, judgeC, judgeS, make: cards },
        touch: {
          get y() { return LAB.pt.y; },
          grab(p, test) { if (s.t && !s.done && !auto()) return false; const q = LAB.pt, f = q.onY(.05), fc = q.onY(CY), fl = q.onY(LY), vis = !(s.done && story() && !wrongX()); let g = null; if (vis && q.px(lp) < Math.max(34, document.getElementById('gl').getBoundingClientRect().width * .075)) g = { lens: 1 }; else if (!story() && fc && pile() >= 0 && Math.abs(fc.x) < .275 && Math.abs(fc.z - SZ - .02) < .13) g = { card: 1 }; else if (story()) { const i = q.nearest([0, 1, 2].map(tk), 46); if (i >= 0) g = { tok: i }; } if (!g && !story() && fc && Math.abs(fc.z - SZ - .02) < .13) { const k = [-1, 1].find(k => Math.abs(fc.x - k * MATX) < MATW / 2 + .01); if (k) g = { mat: k }; else if (Math.abs(fc.x) < .275) g = { mat: 2 }; } if (test || !g) return !!g; if (g.mat) { held = g; return true; } change(); held = g; const h = g.lens ? lp : g.card ? [0, CY, SZ + .02] : tk(g.tok), e = g.card ? fc : g.lens ? fl : f; g.off = e ? [e.x - h[0], e.z - h[2]] : [0, 0]; hx = [h[0], h[2]]; return true; },
          move() { const h = held, f = LAB.pt.onY(h && h.card ? CY : h && h.lens ? LY : .05); if (!h || h.mat) return; if (!h.go) { h.go = 1; msg = null; } if (!f) return; hx = [Math.max(-.62, Math.min(.62, f.x - h.off[0])), Math.max(-.3, Math.min(.5, f.z - h.off[1]))]; if (h.lens) { used.l = 1; lp = [hx[0], LY, Math.max(-.28, Math.min(.27, hx[1]))]; const q = mudPt(lp), k = under2(q[0], q[1]); tell(k); } },
          up(mv) { const h = held; held = null; if (!h) return; if (h.mat) { if (h.mat === 2) { change(); if (pile() < 0) msg = ['All cards are laid', 'Press Check, or tap a board to take a card back.']; } else back(h.mat < 0 ? 'see' : 'guess'); return; } if (!mv || !h.go) { msg = h.lens ? ['Your magnifying glass', 'Drag it over the marks in the mud.'] : h.card ? ['Seen or guessed?', 'Drag the card to the left or to the right.'] : [cap(WHO[ord[h.tok]]), `It is ${['first', 'second', 'last'][h.tok]} in your story. Drag it to another place.`]; return; } if (h.card) { if (hx[0] < -.2) lay('see'); else if (hx[0] > .2) lay('guess'); else msg = ['The card is back', 'Drop it on “I see” or on “I guess”.']; } else if (h.tok !== undefined) { const j = SX.reduce((e, x, i) => Math.abs(x - hx[0]) < Math.abs(SX[e] - hx[0]) ? i : e, 0), k = ord[h.tok]; if (j !== h.tok) { o['x' + ord[j]] = SX[j]; o['x' + k] = hx[0]; o['z' + k] = hx[1]; swap(h.tok, j); } } },
          tap() { if (s.t && !s.done) return; const g = LAB.pt.onY(.02); if (g && Math.abs(g.x) < U.W / 2 && Math.abs(g.z - MZ) < U.D / 2 && !s.done) { const c = LAB.engine.controls.object.position, t = (LY - .008) / (c.y - .008); used.l = 1; lp = [g.x + (c.x - g.x) * t, LY, g.z + (c.z - g.z) * t]; tell(under2(g.x, g.z)); } else change(); }
        },
        sync() {
          const A = auto(), t = s.done ? 99 : s.t, S = story(), F = film(), O = order(), d = s.P.d; field[0].visible = !F; field[1].visible = F;
          /* walkers */
          for (const k of U.KIND) walk[k].visible = false; if (F) { const i = Math.min(3, Math.floor(t / TW)), v = Math.min(1, t / TW - i); let x = 9; if (i < 3) x = pass(O[i], v); draw(O, i, i < 3 ? x : 9); }
          if (S) O.forEach((k, i) => { const g = walk[k], busy = F && !s.done && Math.floor(t / TW) === i; if (busy) return; if (F && !s.done) { g.visible = Math.floor(t / TW) < i; } else g.visible = true; const hd = held && held.tok === i && held.go; let x = SX[i], z = SZ, y = SY; if (hd) { x = hx[0]; z = hx[1]; y = SY + .05; o['x' + k] = x; o['z' + k] = z; o['y' + k] = y; } else if (!A) { x = LAB.glide(o, 'x' + k, x, .001); z = LAB.glide(o, 'z' + k, z, .001); y = LAB.glide(o, 'y' + k, y, .001); } g.position.set(x - .01, y, z); g.rotation.y = .25; g.go(0); g.children[0].position.y = 0; });
          pads.forEach(q => { q.visible = S; }); slots.forEach((q, i) => q.put(S ? ['first', 'then', 'last'][i] : '', ['#1d6a4c', '#8a5c08', '#8a2438'][i]));
          /* cards */
          const J = !S && s.done && !A, cur = A ? d === 1 ? t < 2.3 ? 0 : t < 4.6 ? 1 : 2 : -1 : S ? -1 : pile(), hd = held && held.card && held.go, CC = [L.findIndex(q => q[2]), L.findIndex(q => !q[2])], ci = A && cur >= 0 ? cur < 2 ? CC[cur] : -1 : cur; big.put(ci >= 0 && !S ? wrap(L[ci][0]) : '', '#fff8e6', '#1c2a38'); const nx = A || S ? -1 : L.findIndex((_, i) => i > cur && !at[i]); under.put(nx >= 0 && hd ? wrap(L[nx][0]) : '', '#f0e6cc', '#1c2a38');
          let cx = 0, cz = SZ + .02, cy = CY + .004; if (hd) { cx = hx[0]; cz = hx[1]; cy = CY + .04; } else if (A && ci >= 0) { const u = LAB.ease(t, cur ? 3.6 : 1.3, cur ? 4.5 : 2.2); cx = (cur ? 1 : -1) * MATX * u; cy = CY + .004 + .08 * Math.sin(Math.PI * u); } big.position.set(cx, cy, cz);
          const put = (w, i) => mats[i].list(w === 'see' ? 'I see' : 'I guess', w === 'see' ? '#1f5f9e' : '#9a5a10', A ? (i ? t > 4.5 : t > 2.25) ? [[L[CC[i]][1], '']] : [] : hist.filter(k => at[k] === w).map(k => [L[k][1], J ? rightOne(k) ? 'y' : 'n' : ''])); mats.forEach((q, i) => { q.visible = !S; const w = J ? 1.25 : 1; q.scale.setScalar(w); q.position.x = (i ? 1 : -1) * (MATX - (w - 1) * .17); q.position.y = CY + (w - 1) * .1; }); if (!S) { put('see', 0); put('guess', 1); }
          /* lens and rings */
          const cmp = F && s.done ? U.compare(m, O) : null, wr = cmp && cmp.find(q => !q.ok); rings.forEach((g, i) => { g.visible = !!cmp; if (cmp) { g.position.set(cmp[i].at[0], .016, cmp[i].at[1] + MZ); g.material.color.setHex(cmp[i].ok ? 0x18a048 : 0xe02818); } });
          lens.visible = !F || !!wr; let p = lp, look = null; if (A) { const q = this.at.spot, a = [HOME, d === 2 ? q(0) : q(1), d === 2 ? q(1) : q(0), d === 2 ? q(2) : q(1)], u = Math.min(2.999, Math.max(0, (t > 90 ? 5.2 : t) - .4) / 1.6), i = Math.floor(u), e = K.clamp((u - i) * 2, 0, 1), f = e * e * (3 - 2 * e); p = a[i].map((v, n) => v + (a[i + 1][n] - v) * f); } if (wr) { look = [wr.at[0], wr.at[1] + MZ]; p = [wr.at[0] - .25 * (wr.at[0] > -.3 ? 1 : -1), LY, wr.at[1] + MZ - .04]; }
          if (held && held.lens || A || wr) { lens.position.set(...p); if (!A) [o.lx, o.ly, o.lz] = p; } else lens.position.set(LAB.glide(o, 'lx', p[0], .001), LAB.glide(o, 'ly', p[1], .001), LAB.glide(o, 'lz', p[2], .001)); const e = look || mudPt(lens.position.toArray()); view(+e[0].toFixed(4), +e[1].toFixed(4));
        },
        read() {
          const A = auto(), d = s.done, S = story(), n = nl(), q = mudPt(lens.position.toArray()), k = under2(q[0], q[1]); let v;
          if (A) v = s.P.d === 1 ? s.t < 2.3 ? ['equation', 'You can see it', 'This is an observation: it lies in front of you.'] : ['equation', 'Nobody saw it', 'This is a guess. It may be right or not.'] : s.P.d === 2 ? ['equation', LOOK[k][0], LOOK[k][1]] : d ? judgeS(m, m.start).map((x, i) => i === 0 ? 'equation' : x) : ['equation', 'One after the other ...', 'Each walker leaves marks on top of the older ones.'];
          else if (msg && !s.t) v = ['equation', ...msg]; else if (s.nudge) v = S ? ['equation', 'Look at the crossings first', 'This order is only a start. Drag the walkers into your own order.'] : ['equation', `${nc(6 - n)} ${n === 5 ? 'is' : 'are'} still waiting`, 'Drag each card to “I see” or to “I guess”.'];
          else if (S) v = d ? judgeS(m, ord) : s.t ? ['equation', `${cap(WHO[ord[Math.min(2, Math.floor(s.t / TW))]])} walks ...`.replace('cycle walks', 'cycle rolls'), 'Your story on fresh mud. Rings will show which crossings fit.'] : !moved ? ['equation', 'Who came first?', 'Look with the lens where two tracks cross. Then drag the walkers into order.'] : ['equation', 'Is this the right order?', 'Look at the crossings. Then press Check.'];
          else v = d ? judgeC(L, at) : s.t ? ['equation', 'Checking ...', 'Can you really see it?'] : pile() < 0 ? ['equation', 'All cards are laid', 'Press Check.'] : ['equation', 'Do you see it or guess it?', 'Look at the mud. Then drag the card to the left or to the right.'];
          return { r: { l: lens.visible ? d && S && !A ? 'the real mud' : LOOK[k][2] : '–', n: A ? '–' : `${n} of 6`, c: d && !S && !A ? L.filter((_, i) => rightOne(i)).length + ' of 6' : '?', x: d && S && !(A && s.P.d !== 3) ? U.compare(m, order()).filter(x => x.ok).length + ' of 3' : '?' }, verdict: v, table: LAB.rec(s, ['Job', 'Mud', 'Right'], 'Check one') };
        },
        labels: [{ cls: 'cyan', text: () => !auto() && !used.l && !held && !s.t && !s.done ? 'drag me' : s.done && story() && !auto() && wrongX() ? 'the real mud' : '', at: v => v.set(lens.position.x, lens.position.y + .09, lens.position.z - .07), pr: 5, lift: 4 }, { cls: 'amber', text: () => !auto() && !held && !s.t && !s.done && (story() ? !used.s : !used.c) ? story() ? 'drag me' : 'drag me left or right' : '', at: v => story() ? v.set(SX[1], SY + .2, SZ) : v.set(0, CY + .07, SZ - .06), pr: 4, lift: 2 }, { cls: 'net', text: () => film() && s.done ? 'your story' : '', at: v => v.set(.5 * m.flip, .02, MZ + .2), pr: 3, lift: 0 }]
      };
    }
  });
})();

/* ===== tabs/3-the-question-wheels ===== */
(function () {
  const K = LAB.kit, M = K.mat, P = LAB.pick, T = THREE, HP = Math.PI / 2, AQ = LAB.aq, rnd = LAB.rnd, one = t => t.replace('\n', ' ');
  const LW = ['What happens\nif', 'How many\nmoths', 'Which\nflowers', 'How far does\nthe snail', 'Is the\nMoon', 'Which\nmoths', 'When do\nthe flowers'], RW = ['we switch off\nthe lamp?', 'come to\nthe lamp?', 'open in the\nevening?', 'are the most\nbeautiful?', 'crawl in\none minute?', 'nicer than\nthe stars?', 'the snail finds\na wet leaf?'], N = 7;
  /* Questions that make sense: left wheel, right wheel → [key, can a test or a closer look tell?, short name] */
  const ASK = { '0,0': ['off', 1, 'lamp off?'], '0,6': ['leaf', 1, 'wet leaf?'], '1,1': ['count', 1, 'how many moths?'], '5,1': ['kinds', 1, 'which moths?'], '5,3': ['bestmoth', 0, 'best moth?'], '2,2': ['open', 1, 'which flowers?'], '6,2': ['when', 1, 'when open?'], '2,3': ['bestflower', 0, 'best flower?'], '3,4': ['far', 1, 'how far?'], '4,5': ['moon', 0, 'Moon or stars?'] }, ALL = Object.keys(ASK).length, LIKE = { bestmoth: ['brown!', 'white!', 'all!'], bestflower: ['white!', 'red!', 'both!'], moon: ['Moon!', 'stars!', 'both!'] };
  const moths = n => n ? [3 + Math.floor(rnd(n, 41) * 3), 2 + Math.floor(rnd(n, 42) * 3)] : [4, 3], white = (i, nb, nw) => i % 2 === 1 && i / 2 < nw || i >= 2 * nb ? 1 : 0, whole = (l, r) => `${one(LW[l])} ${one(RW[r])}`;
  const odd = (l, r) => { const q = `“${whole(l, r)}”`, k = l === 2 || l === 6 ? r === 1 ? 'Flowers cannot fly!' : r === 4 ? 'Flowers cannot crawl!' : '' : l === 1 || l === 5 ? r === 2 ? 'Moths do not open!' : r === 4 ? 'Moths fly. Who crawls here?' : '' : ''; return ['equation', k || 'These words do not fit yet', `${q} Turn a wheel.`]; };
  const answer = (k, n) => { const [b, w] = moths(n); return { off: ['moths fly off', 'Most moths fly away', 'And look up: without the lamp we see more stars.'], leaf: ['to the wet leaf', 'It crawls to the wet leaf', 'Snails like damp places. This one leaves the dry leaf alone.'], count: [b + w + ' moths', b + w + ' moths this evening', 'We counted them one by one. Tomorrow it can be another number.'], kinds: [`${b} brown, ${w} white`, `${b} brown and ${w} white ones`, 'We looked closely and sorted them by colour.'], open: ['the white ones', 'The white moonflowers open', 'And most red hibiscus flowers close in the evening!'], when: ['about 7 o\u2019clock', 'At about 7 in the evening', 'We sat down, watched the white moonflower and looked at a clock.'], far: ['about 6 cm', 'About 6 cm in one minute', 'We put a ruler beside the snail and looked at a clock.'], bestmoth: ['three answers', 'Three children, three answers', 'Each child likes something different. There is nothing to count or measure.'], bestflower: ['three answers', 'Three children, three answers', 'Each child likes something different. There is nothing to count or measure.'], moon: ['three answers', 'Three children, three answers', 'Each child likes something different. There is nothing to count or measure.'] }[k]; };
  const RH = .12, RY = -.085, RZ = .175, XL = -.21, XR = .215, WL = .38, WR = .44, SGX = [-.522, .552], SGW = .158, DEMO = { 1: [1, 1], 2: [2, 3], 3: [0, 0] }, RUN = 5.4, mod = v => ((v % N) + N) % N, SX0 = .47;
  LAB.act({
    nav: 'The question wheels', title: 'Build a question', startLabel: 'Check', hold: 3.4, keep: 8, cam: { target: [0, .108, 0], dir: [0, .09, 1], w: 1.36, wNarrow: 1.34, h: .75 },
    explain: 'It is evening in the garden. What would you like to know? Turn the two wheels until the words make a question. Can a test or a closer look answer it? Or does everybody think differently?',
    params: [{ key: 'l', type: 'range', label: 'Left wheel', min: 1, max: N, step: 1, dec: 0, unit: '', def: 3, fmt: v => one(LW[v - 1]) + ' ...' }, { key: 'r', type: 'range', label: 'Right wheel', min: 1, max: N, step: 1, dec: 0, unit: '', def: 5, fmt: v => '... ' + one(RW[v - 1]) }, { key: 'g', type: 'choice', label: 'My guess', def: '', options: P(['y', 'A test can tell'], ['n', 'No test can tell']) }],
    reads: [{ k: 'w', label: 'Do the words fit?', c: 'amber' }, { k: 'g', label: 'Your guess', c: 'cyan' }, { k: 'a', label: 'Answer', c: 'net' }, { k: 'n', label: 'Questions answered' }], table: true,
    steps: ['Drag the wheels up or down. Do the words fit together?', 'Tap a sign: can a test tell, or can no test tell?', 'Press Check. The garden or the children answer.', `There are ${ALL} good questions on the wheels. Find them all.`],
    remember: ['Curious people ask: What? How many? When? What happens if?', 'To look, count, measure or try out: all this is testing.', 'A test can answer: How far does a snail crawl in a minute?', 'No test can answer: Which flower is the most beautiful? People think differently.'],
    auto: [{ set: { d: 1, l: 2, r: 2, g: '' }, say: 'How many? Look and count!' }, { set: { d: 2, l: 3, r: 4, g: '' }, say: 'The most beautiful? Ask three children.' }, { set: { d: 3, l: 1, r: 1, g: '' }, say: 'What happens if ...? Try it out!' }],
    note: 'In fast time. Animals and flowers drawn larger.', start: { d: '', l: 3, r: 5, g: '' },
    make(s, B2) {
      const { root, b } = B2, X = (w, h, d, c, p, r = .004) => b.add(K.rbox(w, h, d, r, 1), M.satin(c), p), wood = 0x8a5a30;
      /* machine with two wheels */
      X(1.02, .03, .03, wood, [0, RY + RH / 2 + .016, .297]); X(1.02, .03, .03, wood, [0, RY - RH / 2 - .016, .297]); X(1.04, .014, .15, 0xa8743e, [0, RY + RH / 2 + .034, .237]); for (const x of [-.415, -.008, .452]) X(.024, RH + .05, .03, wood, [x, RY, .298]);
      const wl = AQ.roller(root, WL, RH, LW, '#fff2cc'), wr = AQ.roller(root, WR, RH, RW, '#dcefff'); wl.position.set(XL, RY, RZ); wr.position.set(XR, RY, RZ);
      const fm = new T.MeshStandardMaterial({ color: 0x8a8f94, roughness: .5, emissive: 0x000000 }), rims = [[0, RY + RH / 2 + .003, .9, .007], [0, RY - RH / 2 - .003, .9, .007]].map(([x, y, w, h]) => { const q = K.mesh(K.box(w - .03, h, .006), fm, [x + .018, y, .314], null, false); root.add(q); return q; }), sign = SGX.map(x => AQ.tag(root, [x, RY, .3], SGW, RH, 300)); for (const x of SGX) X(SGW + .016, RH + .02, .012, wood, [x, RY, .291]);
      /* garden */
      const lamp = AQ.lamp(root, .4), LH = [-.45, lamp.head, -.2]; lamp.position.set(LH[0], 0, LH[2]); const fw = AQ.flower(root, 'white', .27), fr = AQ.flower(root, 'red', .27); fw.position.set(-.13, 0, -.1); fr.position.set(.1, 0, -.12); const bugs = AQ.moths(root, 12);
      b.add(K.rbox(.5, .1, .15, .016, 2), M.matte(0xa4a8a8), [SX0, .05, -.02]); const ruler = new T.Mesh(new T.PlaneGeometry(.33, .066), new T.MeshBasicMaterial({ toneMapped: false, map: K.canvasTex(1100, 220, (c, w, h) => { c.fillStyle = '#ffe28a'; c.fillRect(0, 0, w, h); c.fillStyle = '#26323c'; c.textAlign = 'center'; c.font = '800 112px system-ui,sans-serif'; for (let i = 0; i <= 10; i++) { const x = 50 + i * 100; c.fillRect(x - 3, 0, 6, 34); if (i % 2 === 0) c.fillText(i, i === 10 ? x - 26 : x, 180); if (i < 10) c.fillRect(x + 48, 0, 4, 20); } }) })); ruler.position.set(SX0 + .03, .064, .058); root.add(ruler); const nose = .055, cm = v => SX0 - .12 + .03 * v;
      const snail = LAB.lv.make(root, 'snail', .14), lg = (c, d) => { const g = new T.Group(), sh = new T.Shape(); sh.moveTo(-.045, 0); sh.quadraticCurveTo(0, .04, .05, 0); sh.quadraticCurveTo(0, -.04, -.045, 0); g.add(K.mesh(new T.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: false }).rotateX(-HP), M.satin(c)), K.mesh(K.box(.085, .002, .003), M.matte(d), [0, .0045, 0], null, false)); root.add(g); return g; }, wet = lg(0x2f9a3a, 0x8ad070), dry = lg(0xa8763c, 0x6a4420); for (let i = 0; i < 6; i++) wet.add(K.mesh(new T.SphereGeometry(.0055, 10, 7), new T.MeshPhysicalMaterial({ color: 0xbfe4ff, roughness: .05, clearcoat: 1, envMapIntensity: 1.4 }), [-.024 + .0105 * i, .006, (i % 2 ? .009 : -.009)], null, false)); wet.position.set(SX0 + .15, .101, -.01); dry.position.set(SX0 - .15, .101, -.01); dry.rotation.y = 2.6;
      const kids = [[-.3, { shirt: 0xe8a428, legs: 0xa82c5a, skirt: true, long: true, skin: 0xa86c42 }], [-.01, { shirt: 0x3a9a5a, legs: 0x2f4a7a, skin: 0x7a4a2c }], [.27, { shirt: 0xd8484a, legs: 0x3a4a5a, skin: 0xb87a4c }]].map(([x, o]) => LAB.nu.kid(root, [x, 0, -.56], .4, o)), say = [-.3, -.01, .27].map(x => AQ.tag(root, [x, .45, -.5], .235, .085, 300)), clock = AQ.tag(root, [.47, .27, -.1], .25, .08, 320), nums = Array.from({ length: 12 }, () => AQ.tag(root, [0, 0, 0], .074, .064, 100));
      const moon = new T.Mesh(new T.CircleGeometry(.24, 40), new T.MeshBasicMaterial({ fog: false, toneMapped: false, map: K.canvasTex(128, 128, (c, w) => { c.fillStyle = '#fff6d8'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(190,180,150,.55)'; for (const [x, y, r] of [[44, 42, 15], [74, 58, 19], [52, 84, 12], [88, 32, 8], [90, 88, 9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }) })); moon.position.set(3.3, 1.3, -8.9); root.add(moon);
      let cl = 2, cr = 4, held = null, msg = null, was, used = {}, night = 0, ran = false, logged = false, W = 0, awake = 0; const o = {}, found = new Set(), runs = {};
      const auto = () => !!(s.P && s.P.d), L = () => s.P ? s.P.l - 1 : 2, R = () => s.P ? s.P.r - 1 : 4, Q = () => ASK[[L(), R()].join()], near = (c, v) => c + ((mod(v - c) + 3) % N - 3), time = () => s.done ? RUN : s.t;
      const change = () => { LAB.app.playing = false; if (!auto() && s.t > 0 && !s.done && Q()) { const k = Q()[0]; runs[k] = (runs[k] || 0) + 1; } msg = null; s.nudge = false; if (s.t || s.done) s.reset(); awake = Math.max(awake, 1.2); }, setW = (w, v) => { change(); if (w === 'l') { cl = v; s.P.l = mod(v) + 1; } else { cr = v; s.P.r = mod(v) + 1; } s.P.g = ''; used.w = 1; };
      const spot = { l: [XL, RY, .3], r: [XR, RY, .3] };
      return {
        tmax: RUN, clock: () => s.done ? 'answered' : s.t ? 'testing' : auto() ? 'ready' : 'your turn',
        fresh() { s.seen = 0; s.nudge = false; msg = null; logged = false; if (ran) { night++; ran = false; } if (was !== s.P.d) { was = s.P.d; held = null; cl = near(cl, L()); cr = near(cr, R()); if (!was) night = 0; } }, clear() { found.clear(); for (const k in runs) delete runs[k]; s.rows.length = 0; s.P.l = 3; s.P.r = 5; s.P.g = ''; cl = near(cl, 2); cr = near(cr, 4); night = 0; }, ready: () => { msg = null; return auto() || !!Q() && !!s.P.g; },
        after() { if (!s.done || logged) return; logged = true; const q = Q(); if (auto() || !q) return; if (/count|kinds|off/.test(q[0])) ran = true; runs[q[0]] = (runs[q[0]] || 0) + 1; found.add(q[0]); LAB.once(s, () => [q[2], s.P.g === 'y' ? 'test' : 'no test', answer(q[0], night)[0]]); awake = 6; },
        onParam(k) { if (k === 'l' || k === 'r') setW(k, near(k === 'l' ? cl : cr, s.P[k] - 1)); else { change(); used.g = 1; } },
        ease(dt) { const m = LAB.moving; LAB.moving = false; const e = dt > 1 ? .05 : Math.min(.08, dt); if (awake > 0 && !(s.t > 0 && !s.done)) { awake = Math.max(0, awake - e); W += e; return true; } return m && (!LAB.app.playing || !!s.done); },
        at: { wheel: w => spot[w], sign: i => [SGX[i], RY, .3], ASK, answer, odd, whole, moths, L, R, found: () => found.size, now: () => [o.l, o.r] },
        touch: {
          get y() { return LAB.pt.y; },
          grab(p, test) { const f = LAB.pt.onZ(.3); if (!f || Math.abs(f.y - RY) > RH / 2 + .03) return false; const w = Math.abs(f.x - XL) < WL / 2 ? 'l' : Math.abs(f.x - XR) < WR / 2 ? 'r' : f.x < XL ? 'y' : 'n'; if (/[yn]/.test(w) && Math.abs(f.x - SGX[w === 'y' ? 0 : 1]) > SGW / 2 + .03) return false; if (test) return true; held = { w, y: f.y, v: w === 'l' ? cl : cr }; return true; },
          move() { const f = LAB.pt.onZ(.3), h = held; if (!f || !h || /[yn]/.test(h.w)) return; if (!h.go) { h.go = 1; change(); } h.at = h.v + Math.max(-3, Math.min(3, (f.y - h.y) / RH)); o[h.w] = h.at; const n = mod(Math.round(h.at)) + 1; if (s.P[h.w] !== n) { s.P[h.w] = n; s.P.g = ''; } used.w = 1; },
          up(moved) { const h = held; held = null; if (!h) return; if (/[yn]/.test(h.w)) { change(); s.P.g = h.w; used.g = 1; if (!Q()) msg = ['First build a question', 'These words do not fit together yet. Turn a wheel.']; return; } setW(h.w, moved && h.go ? Math.round(h.at) : h.v + 1); },
          tap() { if (s.t && !s.done) return; change(); msg = ['Look around the garden', 'A lamp with moths, flowers, a snail, the Moon. What would you like to know?']; }
        },
        sync() {
          const A = auto(), q = Q(), k = q && (s.t > 0 || s.done) ? q[0] : '', t = time(), tt = W + s.t, e = (a, z) => LAB.ease(t, a, z), [nb, nw] = moths(A ? 0 : night), n = nb + nw;
          if (A) { wl.turn(cl); wr.turn(cr); } else { wl.turn(held && held.w === 'l' && held.go ? o.l : LAB.glide(o, 'l', cl, .004)); wr.turn(held && held.w === 'r' && held.go ? o.r : LAB.glide(o, 'r', cr, .004)); if (Math.abs(o.l - mod(o.l)) > 30) { /* keep the numbers small */ const z = N * Math.floor(o.l / N); o.l -= z; cl -= z; } }
          fm.color.setHex(q ? 0x28b45c : 0x8a8f94); fm.emissive.setHex(q ? 0x0e6a30 : 0x000000); const g = s.P ? s.P.g : '', good = q && s.done ? q[1] ? 'y' : 'n' : ''; sign.forEach((m, i) => { const v = i ? 'n' : 'y', on = g === v; m.put(i ? 'no test\ncan tell' : 'a test\ncan tell', good === v ? '#157a3c' : on ? (good ? '#a8501c' : '#1858a8') : '#e4dcc8', good === v || on ? '#ffffff' : '#3a4650'); });
          /* lamp and moths */
          const flow = k === 'open' || k === 'when', off = k === 'off' ? e(1.9, 2.4) : 0; lamp.on(1 - off); const come = /off|count|kinds/.test(k) ? 1 : 0, MO = []; nums.forEach(m => m.put('')); for (let i = 0; i < n; i++) { const wh = white(i, nb, nw), a = tt * (.55 + .25 * rnd(i, 3)) + i * 2.4, u = i < 2 ? 1 : come ? LAB.ease(t, .1 + i * .16, .9 + i * .16) : 0; if (u <= 0) continue; const line = k === 'count' || k === 'kinds' ? e(2.1, 3) : 0, fly = off && i > 0 ? LAB.ease(t, 2.4 + .12 * i, 4.2 + .12 * i) : 0; if (fly >= 1) continue; const rr = .075 + .07 * rnd(i, 5); let x = LH[0] + rr * Math.cos(a), y = LH[1] + .05 * Math.sin(a * 1.3 + i), z = LH[2] + .09 + .03 * Math.sin(a); const fx = -.9 + 2 * rnd(i, 7), fy = .62 + .3 * rnd(i, 8); x = fx + (x - fx) * u; y = fy + (y - fy) * u; if (fly) { x += (fx - x) * fly; y += (fy - y) * fly; } if (line) { const S = Array.from({ length: n }, (_, j) => j).filter(j => white(j, nb, nw) === wh), col = k === 'kinds' ? S.indexOf(i) : i, row = k === 'kinds' ? wh : 0, L0 = -.24 + col * .085, L1 = .43 - row * .125; x += (L0 - x) * line; y += (L1 - y) * line; z += (-.05 - z) * line; } MO.push([x, y, z, .05 + .025 * line, wh]); if (k === 'count' && t > 3 + i * .17) { const m = nums[i]; m.position.set(-.24 + i * .085, .366, -.03); m.put(String(i + 1), '#ffffff', '#123a5c'); } if (k === 'kinds' && t > 3.2) { const S = Array.from({ length: n }, (_, j) => j).filter(j => white(j, nb, nw) === wh), c = S.indexOf(i), m = nums[i]; m.position.set(-.24 + c * .085, .366 - wh * .125, -.03); m.put(String(c + 1), '#ffffff', '#123a5c'); } } bugs.put(MO, tt);
          /* sky and flowers */
          const hr = 5.5 + (k === 'when' ? 1.6 : 2.5) * e(.3, 4.7), dk = flow ? .06 + .7 * e(.3, 4.7) : .42 + .2 * off; if (B2.dark) { B2.dark(dk); B2.stars(flow ? 46 * Math.max(0, (dk - .35) / .4) : 12 + 70 * off); } const op = flow ? K.smooth(K.clamp((hr - 6.4) / .6, 0, 1)) : 0, sh = flow ? 1 - K.smooth(K.clamp((hr - 5.9) / 1.1, 0, 1)) : .85; fw.open(op); fr.open(sh); const mn = Math.round(hr * 60 / 5) * 5; clock.position.set(SX0, flow ? .27 : .25, -.1);
          /* snail */
          const leaf = R() === 6 && L() === 0, far = k === 'far'; wet.visible = dry.visible = leaf; ruler.visible = L() === 3 || R() === 4; let sx = cm(0) - nose, ry = 0; if (leaf) { sx = SX0; ry = -HP; if (k === 'leaf') { ry = -HP * (1 - e(.5, 1.5)); sx = SX0 + .065 * e(1.3, 4.4); } } else if (far) sx = cm(6 * K.clamp((t - .4) / 4.2, 0, 1)) - nose; if (A) { o.sx = sx; o.ry = ry; } else if (k) { o.sx = sx; o.ry = ry; } else { sx = LAB.glide(o, 'sx', sx, .001); ry = LAB.glide(o, 'ry', ry, .01); } snail.position.set(sx, .1, -.01); snail.rotation.y = ry; snail.scale.x = .14 * (1 + (far || k === 'leaf') * .05 * Math.sin(t * 9) * (s.done ? 0 : 1));
          clock.put(flow ? `${Math.floor(mn / 60)}:${String(mn % 60).padStart(2, '0')}` : far ? `${Math.round(60 * K.clamp((t - .4) / 4.2, 0, 1))} s` : '', '#1c2a5a', '#ffe9a8');
          /* children */
          const like = LIKE[k]; kids.forEach((c, i) => { const u = like ? e(.5 + i * .9, 1 + i * .9) : 0; c.pose(-2.5 * u, .0, 0, 0, .16); say[i].put(like && t > 1 + i * .9 ? like[i] : '', ['#8a5a08', '#1d6a3c', '#a02a2c'][i]); });
        },
        read() {
          const A = auto(), q = Q(), d = s.done, g = s.P.g, run = s.t > 0 && !d; let v, an = '?';
          if (!q) v = msg && !s.t ? ['equation', ...msg] : s.nudge ? ['equation', 'First build a question', 'These words do not fit together yet. Turn a wheel.'] : odd(L(), R());
          else if (run) v = ['equation', q[1] ? { off: 'We switch it off ...', leaf: 'We lay down two leaves ...', count: 'We count ...', kinds: 'We look closely ...', open: 'We wait and watch ...', when: 'We wait and watch ...', far: 'We measure ...' }[q[0]] : 'We ask three children ...', `“${whole(L(), R())}”`];
          else if (d) { const a = answer(q[0], A ? 0 : night), right = (g === 'y') === !!q[1], again = (runs[q[0]] || 1) > 1; an = a[0]; v = A ? ['equation rest', a[1], a[2]] : again ? ['equation', a[1], a[2] + ' You have asked this before. Build another question!'] : [right ? 'equation rest' : 'equation', a[1], a[2] + (right ? found.size === ALL ? ` You answered all ${ALL} questions!` : ' Your guess was right!' : q[1] ? ' So a test can tell!' : ' So no test can tell.')]; }
          else v = msg ? ['equation', ...msg] : s.nudge ? ['equation', 'Guess first', 'Tap a sign: “a test can tell” or “no test can tell”.'] : ['equation', 'A good question!', `“${whole(L(), R())}” ${g ? 'Press Check.' : 'Can a test tell? Tap a sign.'}`];
          return { r: { w: q ? 'yes' : 'not yet', g: A ? '–' : g === 'y' ? 'a test can tell' : g === 'n' ? 'no test can tell' : '?', a: an, n: A ? '–' : `${found.size} of ${ALL}` }, verdict: v, table: LAB.rec(s, ['Question', 'Guess', 'Answer'], 'Ask one') };
        },
        labels: [{ cls: 'amber', text: () => !auto() && !used.w && !held && !s.t && !s.done ? 'turn me' : '', at: v => v.set(XR, RY + RH / 2 + .03, .3), pr: 5, lift: 4 }, { cls: 'cyan', text: () => !auto() && !used.g && used.w && Q() && !s.P.g && !held && !s.t && !s.done ? 'tap your guess' : '', at: v => v.set(SGX[0], RY + RH / 2, .3), pr: 5, lift: 6 }]
      };
    }
  });
})();

/* ===== tabs/4-challenge ===== */
LAB.quiz({
  title: 'Look, guess, ask', explain: 'Five short problems about looking, guessing and asking.', note: 'Everybody can ask good questions.',
  params: [{ key: 'a', type: 'choice', label: 'It is only a guess', options: LAB.pick(['the cat did it', 'the cat did it'], ['it is blue', 'it is blue'], ['three pieces', 'three pieces']) }, { key: 'b', type: 'choice', label: 'In the box is', options: LAB.pick(['a rubber ball', 'a rubber ball'], ['a steel ball', 'a steel ball'], ['a glass marble', 'a glass marble']) }, { key: 'c', type: 'choice', label: 'A test can answer the', options: LAB.pick(['song question', 'song question'], ['ball question', 'ball question'], ['colour question', 'colour question']) }, { key: 'd', type: 'choice', label: 'Last came', options: LAB.pick(['the child', 'the child'], ['the dog', 'the dog'], ['the cycle', 'the cycle']) }, { key: 'e', type: 'range', label: 'Still possible', min: 0, max: 8, step: 1, dec: 0, unit: '', def: 0, fmt: v => v + (v === 1 ? ' thing' : ' things') }],
  missions: {
    1: { n: 'The broken cup', q: 'Ravi finds a cup on the floor. He says: “It is blue. It lies there in three pieces. The cat did it!” Which part is only a guess?', use: ['a'], check: P => P.a === 'the cat did it' || (P.a === 'it is blue' ? 'He can see the colour. What did nobody see?' : 'He can count the pieces. What did nobody see?'), eff: 'Nobody saw the cat do it. Perhaps it was the wind. Ravi has to find out.' },
    2: { n: 'The closed box', q: 'Meera tilts a box gently: something rolls. She hears “clink”. A magnet does not pull it. What can be in the box?', use: ['b'], check: P => P.b === 'a glass marble' || (P.b === 'a rubber ball' ? 'A rubber ball rolls, too. But does it go “clink”?' : 'A steel ball rolls and clinks. But a magnet pulls a steel ball.'), eff: 'It rolls, it clinks and the magnet does not pull it: only the glass marble fits all three clues.' },
    3: { n: 'Three questions', q: 'Meera asks: “Which song is the nicest? Which colour is the best? Which of my two balls bounces higher?” Which question can a test answer?', use: ['c'], check: P => P.c === 'ball question' || (P.c === 'song question' ? 'Ask three friends. Each may like a different song. What can you measure?' : 'People like different colours. What can you measure?'), eff: 'Drop both balls from the same height and look. Which one goes higher?' },
    4: { n: 'Marks in the mud', q: 'A cycle line cuts through a paw mark. A shoe mark lies on top of the cycle line. Who came last?', use: ['d'], check: P => P.d === 'the child' || (P.d === 'the dog' ? 'The cycle line cuts the paw mark. So the dog was there before the cycle.' : 'Something lies on top of the cycle line. What is it?'), eff: 'First the dog, then the cycle, last the child. The mark on top is the newest.' },
    5: { n: 'Rule them out', q: 'Eight things could be in a box. The clue “it rolls” rules out 5 of them. The clue “it clinks” rules out 1 more. How many things are still possible?', use: ['e'], check: P => P.e === 2 || (P.e === 3 ? 'This is after the first clue. The second clue rules out 1 more.' : P.e === 6 ? 'So many are ruled out. How many of the 8 are left?' : P.e < 2 ? 'Too few. Take 5 away from 8, then 1 more.' : 'Too many. Take 5 away from 8, then 1 more.'), eff: '8 − 5 − 1 = 2. Two things still fit, so you need one more clue.' }
  },
  steps: ['Read the problem.', 'What do you know? What do you only guess?', 'Choose an answer.', 'Press Check.'], remember: ['Seen, heard, felt or measured: an observation.', 'Not seen, only thought: a guess.', 'Each clue rules something out.', 'Ask so that a test can answer.'],
  auto: [{ set: { m: 1, a: 'it is blue' }, say: 'No: he can see the colour.' }, { set: { m: 1, a: 'the cat did it' }, say: 'Nobody saw the cat do it.' }, { set: { m: 5, e: 2 }, say: 'Take away 5, then 1 more.' }]
}, { 1: [['he sees', 'a cup', 'on the floor'], ['he says', '3 things', 'one is a guess'], ['only a guess', 'the cat did it', '']], 2: [['it', 'rolls', 'and clinks'], ['the magnet', 'pulls nothing', ''], ['it fits', 'a glass marble', '']], 3: [['Meera', 'asks', 'three questions'], ['a test', 'measures', 'or compares'], ['a test can tell', 'ball question', '']], 4: [['cycle line', 'cuts', 'a paw mark'], ['shoe mark', 'on top of', 'the cycle line'], ['last came', 'the child', '']], 5: [['at first', '8', 'things'], ['ruled out', '5 and 1', 'things'], ['left', '2', 'things']] }, { e: '' });

/* ===== app ===== */
/* Interface, Auto/Manual control and the main loop. */
(function () {
  const E = LAB.engine, K = LAB.kit, $ = id => document.getElementById(id), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width:820px),(max-height:519px),(max-width:1099px) and (max-height:599px)'); // small screens show the main result on the 3D view
  const PAGES = ['box','tracks','ask','challenge'];
  const A = LAB.app = { i: -1, tab: null, sim: null, mode: 'auto', playing: false, sc: 0, hold: 0, busy: false, cache: [] };
  let ui = {}, lastUi = 0, visible = true;

  /* ---------- panel ---------- */
  const CLS = { amber: 'ground', cyan: 'moving', net: 'netf' };
  function card(p, title, cls) { const s = el('section', 'card' + (cls ? ' ' + cls : '')); s.append(el('h2', '', title)); p.append(s); return s; }
  function buildPanel() {
    const t = A.tab, sec = $(PAGES[A.i]), p = sec.querySelector('.panel');
    document.querySelectorAll('.lab').forEach(s => { s.hidden = s !== sec; }); let lf = sec.querySelector('.left'); if (!lf) { lf = el('div', 'left'); sec.prepend(lf); } document.querySelectorAll('.left > .card').forEach(x => x.remove()); lf.prepend($('stage')); // the one 3D view moves to the open page
    document.querySelectorAll('.panel').forEach(x => { x.textContent = ''; x.removeAttribute('id'); }); p.id = 'panel'; ui = { p: {}, v: {}, row: {} };
    const btn = (id, label, cls, fn) => { const b = el('button', 'btn' + (cls ? ' ' + cls : ''), label); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; };
    const c = card(p, t.title, 'ctl');
    const ac = el('div', 'action'); ac.append(btn('play', 'Start', 'primary', A.play), btn('reset', 'Reset', '', A.reset), btn('mAuto', 'Auto', '', () => setMode('auto')), btn('mManual', 'Manual', '', () => setMode('manual'))); c.append(ac);
    for (const q of t.params) {
      const r = el('div', 'control row'), id = 'p-' + q.key; ui.row[q.key] = r;
      if (q.type === 'range' || q.type === 'time') {
        const h = el('div', 'control-head'), l = el('label', '', q.label), o = el('output'), n = el('input'); l.htmlFor = id; o.htmlFor = id; h.append(l, o);
        Object.assign(n, { type: 'range', id, min: q.min, max: q.max, step: q.step }); n.addEventListener('input', () => user(q, +n.value)); r.append(h, n); ui.p[q.key] = { n, o };
      } else if (q.type === 'choice' || q.type === 'pad') {
        const one = q.type === 'pad' && q.options.length === 1, h = el('div', one ? 'sr' : 'control-head'), l = el('span', '', q.label), s = el('div', 'seg'); l.id = id; h.append(l); s.setAttribute('role', 'group'); s.setAttribute('aria-labelledby', id);
        const bs = q.options.map(o => { const b = btn('', o.label, '', () => user(q, o.v)); b._v = o.v; s.append(b); return b; }); r.append(h, s); ui.p[q.key] = q.type === 'pad' ? {} : { bs };
      } else { const b = btn('', q.label, 'act', () => user(q)); r.append(b); ui.p[q.key] = { b }; }
      c.append(r);
    }
    const m = card(lf, 'Live readings', 'live'); ui.vs = el('div', 'equation'); ui.vt = el('p', 'verdict-text'); m.append(ui.vs, ui.vt);
    if (t.pips) { ui.pips = el('div', 'pips'); ui.pips.setAttribute('role', 'img'); for (let i = 0; i < t.pips; i++) ui.pips.append(el('span')); m.append(ui.pips); }
    const d = el('div', 'readings'); for (const q of t.reads) { const x = el('div', 'reading'), b = el('b', CLS[q.c] || ''); x.append(el('span', '', q.label), b); d.append(x); ui.v[q.k] = b; } m.append(d);
    const inf = el('section', 'card info'), tl = el('div', 'itabs'), pane = {}, tabB = {}; tl.setAttribute('role', 'tablist'); tl.setAttribute('aria-label', 'Help and results'); p.append(inf); inf.append(tl); ui.tabB = tabB; ui.tn = 0;
    ui.show = k => { for (const j in pane) { pane[j].hidden = j !== k; tabB[j].setAttribute('aria-selected', j === k); } };
    for (const [k, n] of [['steps', 'What to do'], ...(t.table ? [['table', 'My results']] : []), ['facts', 'Remember']]) { const b = tabB[k] = el('button', '', n), d = pane[k] = el('div', 'ipane'); b.type = 'button'; b.id = 'i-' + k; d.id = 'pane-' + k; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', d.id); d.setAttribute('role', 'tabpanel'); d.setAttribute('aria-labelledby', b.id); b.addEventListener('click', () => ui.show(k)); tl.append(b); inf.append(d); }
    if (t.table) { ui.tw = el('div', 'table-wrap'); pane.table.append(ui.tw); }
    const ol = el('ol'); t.steps.forEach(x => ol.append(el('li', '', x))); pane.steps.append(el('p', '', t.explain), ol);
    const ul = el('ul'); t.remember.forEach(x => ul.append(el('li', '', x))); pane.facts.append(ul, el('p', 'simple', t.note || '')); ui.show('steps');
  }
  const set = (e, s) => { if (e._s !== s) { e.textContent = s; e._s = s; if (e.parentNode && e.parentNode.className === 'reading' && (e.style.fontSize || String(s).length > 14)) { e.style.fontSize = ''; const w = e.scrollWidth, c = e.clientWidth; if (c && w > c) e.style.fontSize = Math.max(10.5, parseFloat(getComputedStyle(e).fontSize) * c / w * .98).toFixed(1) + 'px'; } } };
  function syncUI() {
    const s = A.sim, t = A.tab; if (!s) return;
    for (const q of t.params) {
      if (q.show) { const h = !q.show(s); if (ui.row[q.key].hidden !== h) ui.row[q.key].hidden = h; } // controls that this mission does not use
      const u = ui.p[q.key], v = q.type === 'time' ? s.t : s.P[q.key];
      if (u.n) { if (q.type === 'time' && s.tmax && +u.n.max !== s.tmax) u.n.max = s.tmax; if (document.activeElement !== u.n || +u.n.value !== v) u.n.value = v; const w = u.n.value + '|' + v; if (u._w !== w) { u._w = w; u.n.style.setProperty('--f', (v - q.min) / (u.n.max - q.min) * 100 + '%'); const x = q.fmt ? q.fmt(v) : LAB.fmt(v, q.dec === undefined ? 1 : q.dec) + ' ' + q.unit; set(u.o, x); u.n.setAttribute('aria-valuetext', x); } }
      if (u.bs) u.bs.forEach(b => { const p = String(b._v === v); if (b.getAttribute('aria-pressed') !== p) b.setAttribute('aria-pressed', p); });
    }
    const r = s.read(); for (const k in r.r) set(ui.v[k], r.r[k]);
    const c = r.verdict[0].startsWith('equation') ? r.verdict[0] : 'equation ' + r.verdict[0]; if (ui.vs.className !== c) ui.vs.className = c; set(ui.vs, r.verdict[1]); set(ui.vt, r.verdict[2]);
    if (r.table) { const key = JSON.stringify(r.table); if (ui.tk !== key) { ui.tk = key; const tb = el('table'), h = el('thead'), hr = el('tr'); r.table.head.forEach(x => { const e = el('th', CLS[x.c] || '', x.t === undefined ? x : x.t); e.scope = 'col'; hr.append(e); }); h.append(hr); const b = el('tbody'); r.table.rows.forEach(w => { const tr = el('tr'); w.forEach((x, i) => { const e = el(i ? 'td' : 'th', '', x); if (!i) e.scope = 'row'; tr.append(e); }); b.append(tr); }); tb.append(h, b); ui.tw.replaceChildren(tb); const real = r.table.rows[0][1] === '–' ? 0 : r.table.rows.length; set(ui.tabB.table, real ? `My results (${real})` : 'My results'); if (real && A.mode === 'manual' && ui.tk0 !== undefined) ui.show('table'); ui.tk0 = 1; } }
    if (ui.pips) { const g = s.passed(); [...ui.pips.children].forEach((e, i) => { e.className = g.has(i + 1) ? 'ok' : ''; }); ui.pips.setAttribute('aria-label', g.size + ' of ' + t.pips + ' missions completed'); }
    set($('stateText'), (A.mode === 'auto' ? 'Auto' : 'Manual') + ', ' + (A.playing && !(s.live && s.done) ? 'running' : s.live && (s.done || A.mode === 'manual') ? 'live' : s.done ? 'finished' : s.t > 0 ? 'paused' : 'ready') + (s.clock() === 'ready' ? '' : ' · ' + s.clock()));
    set($('play'), A.playing ? 'Pause' : s.done && A.mode === 'manual' ? 'Run again' : s.t > 0 ? 'Resume' : A.mode === 'manual' && t.startLabel || 'Start');
    $('mAuto').setAttribute('aria-pressed', A.mode === 'auto'); $('mManual').setAttribute('aria-pressed', A.mode === 'manual');
    set($('caption'), A.mode === 'auto' ? t.auto[A.sc].say : small.matches ? r.verdict[1] : '');
  }
  const refresh = () => { A.sim.sync(); E.dirty = true; syncUI(); };

  /* ---------- modes ---------- */
  /* Cross-fade between demos: a picture of the last frame fades out over the new one, so the view never goes dark. */
  const veilOff = () => { const v = $('veil'); v.style.transition = 'none'; v.style.opacity = 0; };
  function veil(fn) {
    if (reduced.matches) { fn(); return; } const v = $('veil'), g = $('gl'); let c = v.firstChild; if (!c) { c = el('canvas'); v.append(c); }
    E.render(); c.width = g.width; c.height = g.height; c.getContext('2d').drawImage(g, 0, 0); v.style.transition = 'none'; v.style.opacity = 1; void v.offsetWidth; fn(); E.render(); v.style.transition = ''; v.style.opacity = 0;
  }
  function scenario(i) { const s = A.sim; A.sc = i % A.tab.auto.length; A.hold = 0; Object.assign(s.P, A.tab.auto[A.sc].set); s.reset(); s.snap && s.snap(); refresh(); }
  function setMode(m) { if (A.mode === m) return; A.mode = m; A.hold = 0; if (m === 'auto') { A.playing = true; scenario(0); } else { A.playing = false; A.sim.manual && A.sim.manual(); } refresh(); }
  function user(q, v) { // any use of a control hands over to Manual mode
    const s = A.sim; if (A.mode === 'auto') { A.mode = 'manual'; A.playing = false; s.manual && s.manual(); }
    if (q.type === 'time') { A.playing = false; s.seek(v); } else if (q.type === 'action' || q.type === 'pad') { const r = s.action(q.key, v); if (r === 'play') A.playing = true; if (r === 'stop') A.playing = false; } else { s.P[q.key] = v; if (q.physical) { if (s.done) A.playing = false; s.reset(); } s.onParam && s.onParam(q.key); }
    refresh();
  }
  A.play = () => { const s = A.sim; if (!A.playing && A.mode === 'manual' && s.ready && !s.ready()) { s.nudge = true; refresh(); return; } if (A.playing) A.playing = false; else { if (s.done) { if (A.mode === 'auto') scenario(A.sc + 1); else s.reset(); } A.playing = true; } refresh(); };
  A.reset = () => { A.hold = 0; A.playing = false; if (A.mode === 'auto') scenario(0); else { A.sim.reset(); A.sim.clear && A.sim.clear(); } refresh(); };

  /* ---------- tabs ---------- */
  A.select = i => {
    if (i === A.i) return; A.i = i; A.tab = LAB.tabs[i];
    [...$('tabs').children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    let c = A.cache.find(x => x.i === i);
    if (!c) { const P = {}; A.tab.params.forEach(q => { if (q.def !== undefined) P[q.key] = q.def; }); const sim = A.tab.build(P); sim.P = P; c = { i, sim }; }
    A.cache = A.cache.filter(x => x.i !== i); A.cache.push(c); while (A.cache.length > 3) E.disposeSim(A.cache.shift().sim); // keep at most three scenes in memory
    A.sim = c.sim; A.mode = 'auto'; A.playing = !reduced.matches; buildPanel();
    const n = !!A.sim.views; $('stage').classList.toggle('split', n); $('views').textContent = ''; if (n) A.sim.views.forEach((v, k) => { const d = el('div', v.c); d.append(el('b', CLS[v.c], v.t)); d.style.top = k * 50 + '%'; d.style.height = '50%'; $('views').append(d); });
    set($('note'), A.tab.note || ''); veilOff(); E.setSim(A.sim); scenario(0); E.render(); $('live').textContent = A.tab.title; const tb = $('tab-' + i), nv = $('tabs'); nv.scrollLeft = tb.offsetLeft - (nv.clientWidth - tb.offsetWidth) / 2;
  };

  /* ---------- loop ---------- */
  A.tick = dt => {
    const s = A.sim; if (!s) return;
    if (A.playing && !A.busy) {
      if (!s.done) { s.step(dt * (s.rate ? s.rate() : 1)); s.sync(); E.dirty = true; }
      if (s.done) { if (A.mode === 'manual') { A.playing = false; syncUI(); } else { A.hold += dt; if (A.hold > (A.tab.hold || 2.4)) (A.tab.noVeil ? f => f() : veil)(() => { if (A.mode === 'auto' && A.playing) scenario(A.sc + 1); }); } }
    }
    if (s.ease && s.ease(reduced.matches ? 9 : dt)) { s.sync(); E.dirty = true; }
    E.cameraTick(dt);
  };
  let last = 0;
  function frame(ts) {
    requestAnimationFrame(frame); const ms = ts - last; last = ts; if (A.hands) return; // hands: automated tests drive the clock
    if (document.hidden || !visible || !A.sim) return;
    A.tick(Math.min(.08, ms / 1000));
    if (E.dirty) { E.render(); if (ms < 400) E.tune(ms); }
    if (ts - lastUi > 100 && A.playing) { lastUi = ts; syncUI(); }
  }
  A.syncUI = syncUI;

  /* ---------- start ---------- */
  function start() {
    [...$('tabs').children].forEach((b, i) => b.addEventListener('click', () => A.select(i)));
    $('tabs').addEventListener('keydown', e => { const n = LAB.tabs.length, d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; let i = d ? (A.i + d + n) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1; if (i < 0) return; e.preventDefault(); A.select(i); $('tabs').children[i].focus(); });
    try { E.init($('gl'), $('stage'), $('labels')); } catch (err) { console.warn(err); const m = $('msg'); m.hidden = false; m.textContent = 'This lab needs WebGL to draw in 3D. Turn on hardware acceleration in your browser settings, or open the lab in a recent version of Chrome, Edge, Firefox or Safari.'; return; }
    $('zin').onclick = () => E.zoom(.8); $('zout').onclick = () => E.zoom(1.25); $('home').onclick = () => E.home();
    $('gl').addEventListener('keydown', e => { const f = { ArrowLeft: () => E.orbit(-.12, 0), ArrowRight: () => E.orbit(.12, 0), ArrowUp: () => E.orbit(0, -.08), ArrowDown: () => E.orbit(0, .08), '+': () => E.zoom(.8), '=': () => E.zoom(.8), '-': () => E.zoom(1.25), '0': () => E.home(), ' ': A.play }[e.key]; if (f) { e.preventDefault(); f(); } });
    new IntersectionObserver(x => { visible = x[x.length - 1].isIntersecting; E.dirty = true; }).observe($('stage'));
    document.addEventListener('visibilitychange', () => { E.dirty = true; });
    A.select(0); requestAnimationFrame(frame);
  }
  start();
})();
