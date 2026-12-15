/**
 * PixKit Admin — Interactive Visual UI Feature-Flag Inspector
 * Hover over any option in a tool's 1:1 UI layout to highlight it with a red border,
 * click to Block/Flag or Restore that specific sub-feature live via Firebase RTDB.
 */
(function () {
  'use strict';

  const VISUAL_LAYOUTS = {
    resize: {
      title: 'Resize Image',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Preview</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art">
                  <span>Resize Canvas Preview</span>
                </div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta">
                  <strong>sample-photo.png</strong>
                  <small>1600 × 1200 px</small>
                </div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Resize Settings</h4>
              <p class="vi-sub">Set target pixel dimensions or scale percentage.</p>

              <div class="vi-field-label">
                <span>Dimensions</span>
                <span>Pixels (px)</span>
              </div>
              <div class="vi-input-row">
                <div class="vi-input-box vi-inspectable" data-subflag="dimensionsInput" data-label="Width & Height Inputs">1600</div>
                <button type="button" class="vi-lock-btn vi-inspectable" data-subflag="aspectLock" data-label="Aspect Ratio Lock">⛓</button>
                <div class="vi-input-box vi-inspectable" data-subflag="dimensionsInput" data-label="Width & Height Inputs">1200</div>
              </div>

              <div class="vi-field-label" style="margin-top:14px;">
                <span>Quick Presets</span>
              </div>
              <div class="vi-preset-grid">
                <div class="vi-preset-card active vi-inspectable" data-subflag="presetOriginal" data-label="Original Preset">
                  <strong>Original</strong>
                  <small>1600 × 1200</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetSquare" data-label="Square (1:1) Preset">
                  <strong>Square (1:1)</strong>
                  <small>1080 × 1080</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetStory" data-label="Story (9:16) Preset">
                  <strong>Story (9:16)</strong>
                  <small>1080 × 1920</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetSocial" data-label="Social Preview Preset">
                  <strong>Social Preview</strong>
                  <small>1200 × 630</small>
                </div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Resize & Download Button">Resize &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Apply Dimensions Button">Apply Dimensions</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    crop: {
      title: 'Crop Image',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Crop Framing</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art vi-inspectable" data-subflag="cropBoxOverlay" data-label="Interactive Crop Frame" style="border:2px dashed #fff;">
                  <span>Crop Selection Box</span>
                </div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta">
                  <strong>sample-photo.png</strong>
                  <small>1600 × 1200 px</small>
                </div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Crop Framing</h4>
              <p class="vi-sub">Freely draw with mouse or pick an aspect ratio preset.</p>

              <div class="vi-preset-grid">
                <div class="vi-preset-card active vi-inspectable" data-subflag="presetFreeform" data-label="Freeform Crop">
                  <strong>Freeform</strong>
                  <small>Mouse drag / draw</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetSquare" data-label="Square (1:1) Preset">
                  <strong>Square (1:1)</strong>
                  <small>Avatar / Post</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetPortrait" data-label="Portrait (4:5) Preset">
                  <strong>Portrait (4:5)</strong>
                  <small>Instagram Feed</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetLandscape" data-label="Landscape (16:9) Preset">
                  <strong>Landscape (16:9)</strong>
                  <small>Banner / Video</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetClassic" data-label="Classic (3:2) Preset">
                  <strong>Classic (3:2)</strong>
                  <small>Standard Photo</small>
                </div>
                <div class="vi-preset-card vi-inspectable" data-subflag="presetStory" data-label="Story (9:16) Preset">
                  <strong>Story (9:16)</strong>
                  <small>Reel / Mobile</small>
                </div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Crop & Download Button">Crop &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Apply Crop Button">Apply Crop</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    rotateFlip: {
      title: 'Rotate & Flip',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Orientation</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Orientation Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Angle: 0°</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Rotate &amp; Mirror</h4>
              <p class="vi-sub">Step rotation and horizontal/vertical mirror.</p>

              <div class="vi-field-label"><span>Step Rotation</span></div>
              <div class="vi-preset-grid" style="margin-bottom:12px;">
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="rotateLeft" data-label="90° Left Rotation">↺ 90° Left</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="rotateRight" data-label="90° Right Rotation">↻ 90° Right</button>
              </div>

              <div class="vi-field-label"><span>Mirror / Flip</span></div>
              <div class="vi-preset-grid">
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="flipHoriz" data-label="Flip Horizontal">⇄ Flip Horiz</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="flipVert" data-label="Flip Vertical">⇅ Flip Vert</button>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Apply & Download Button">Apply &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Commit Orientation Button">Commit Orientation</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    compress: {
      title: 'Compress Image',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Compressed Live Preview</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="compareBtn" data-label="Hold to View Original">⇄ Compare</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Compressed Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>198 KB · 94% Savings</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Compression Mode</h4>
              <p class="vi-sub">Choose how you want to optimize your image.</p>

              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px;">
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="modeTarget" data-label="Target Size Mode">🎯 Target Size</button>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="modePixels" data-label="Pixel Size Mode">▦ Pixel Size</button>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="modeManual" data-label="Manual Quality Mode">☷ Manual</button>
              </div>

              <div class="vi-field-label"><span>Target File Size</span><span>KB / MB</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="targetSizeInput" data-label="Target Size Input & Presets" style="margin-bottom:12px;">200 KB · Quick Presets</div>

              <div class="vi-field-label"><span>Export Format</span></div>
              <div class="vi-preset-grid">
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="formatJpeg" data-label="JPEG Export Format">JPEG (Universal)</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="formatWebp" data-label="WebP Export Format">WebP (Ultra Small)</button>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Download Compressed File">↓ Download Compressed File</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Apply & Keep in Studio">✓ Apply &amp; Keep in Studio</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    adjust: {
      title: 'Adjust Light & Tones',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Live Tone Adjustments</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Tone Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Real-time Tone Sliders</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Lighting Controls</h4>
              <p class="vi-sub">Fine-tune brightness, contrast, saturation &amp; warmth.</p>

              <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:16px;">
                <div class="vi-input-box vi-inspectable" data-subflag="brightnessSlider" data-label="Brightness Slider" style="justify-content:space-between;display:flex;padding:0 12px;"><span>Brightness</span><span>100%</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="contrastSlider" data-label="Contrast Slider" style="justify-content:space-between;display:flex;padding:0 12px;"><span>Contrast</span><span>100%</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="saturationSlider" data-label="Saturation Slider" style="justify-content:space-between;display:flex;padding:0 12px;"><span>Saturation</span><span>100%</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="warmthSlider" data-label="Warmth Slider" style="justify-content:space-between;display:flex;padding:0 12px;"><span>Warmth</span><span>0</span></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Apply & Download Button">Apply &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Commit Adjustments Button">Commit Adjustments</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    filters: {
      title: 'Preset Filters',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Filter Look</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Filter Look Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Preset Looks</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Preset Styles</h4>
              <p class="vi-sub">Curated color aesthetics.</p>

              <div class="vi-preset-grid">
                <div class="vi-preset-card active vi-inspectable" data-subflag="filterNatural" data-label="Natural Filter"><strong>Natural</strong><small>Original</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="filterBW" data-label="B&W Classic Filter"><strong>B&amp;W Classic</strong><small>Monochrome</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="filterVintage" data-label="Vintage Filter"><strong>Vintage</strong><small>Sepia &amp; Soft</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="filterWarm" data-label="Warm Film Filter"><strong>Warm Film</strong><small>Golden tone</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="filterCool" data-label="Cool Ocean Filter"><strong>Cool Ocean</strong><small>Clean blue</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="filterCrisp" data-label="Crisp Pop Filter"><strong>Crisp Pop</strong><small>Vibrant punch</small></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Apply & Download Button">Apply &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Commit Look Button">Commit Look</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    addText: {
      title: 'Add Text',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Drag Text on Canvas</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art vi-inspectable" data-subflag="canvasTextDrag" data-label="Canvas Text Dragging"><span>PixKit Studio</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Typography Overlay</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Text Settings</h4>
              <p class="vi-sub">Customize text, position, size &amp; color.</p>

              <div class="vi-field-label"><span>Text Content</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="textContentInput" data-label="Text Content Input" style="margin-bottom:12px;">PixKit Studio</div>

              <div class="vi-field-label"><span>Quick Align Preset</span></div>
              <div class="vi-preset-grid" style="margin-bottom:12px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="alignCenter" data-label="Center Align"><strong>Center</strong></div>
                <div class="vi-preset-card active vi-inspectable" data-subflag="alignBottomRight" data-label="Bottom Right Align"><strong>Bottom Right</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="alignTopLeft" data-label="Top Left Align"><strong>Top Left</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="alignTopRight" data-label="Top Right Align"><strong>Top Right</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="fontSizeSlider" data-label="Font Size Slider" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:10px;"><span>Font Size</span><span>52px</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="textColorPicker" data-label="Text Color Selector" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Color</span><span>White (#FFF)</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Apply & Download Button">Apply &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Commit Text Button">Commit Text</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    drawShapes: {
      title: 'Draw & Shapes',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>✎ Draw mode: Drag on canvas to draw</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearAllBtn" data-label="Clear All Drawings">Clear All</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art vi-inspectable" data-subflag="canvasDraw" data-label="Canvas Drawing & Shapes"><span>Draw &amp; Shape Canvas</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>0 shapes on canvas</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Tools &amp; Shapes</h4>
              <p class="vi-sub">Freehand pen, geometric shapes &amp; move tool.</p>

              <div class="vi-field-label"><span>Mode / Tool</span></div>
              <div class="vi-preset-grid" style="margin-bottom:8px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="modePen" data-label="Pen Tool"><strong>✎ Pen</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="modeMove" data-label="Move / Select Tool"><strong>✋ Move / Select</strong></div>
              </div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="shapeRect" data-label="Rectangle Shape"><strong>Rectangle</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="shapeCircle" data-label="Circle Shape"><strong>Circle</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="shapeArrow" data-label="Arrow Shape"><strong>Arrow</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="strokeWidthSlider" data-label="Stroke Width Slider" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:10px;"><span>Stroke Width</span><span>5px</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="shapeColorPicker" data-label="Shape Color Selector" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Shape Color</span><span>PixKit Lime (#D7F36A)</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Save & Download Button">Save &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Commit Drawings Button">Commit Drawings</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    blur: {
      title: 'Blur & Focus',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>◎ Drag guide on canvas to reposition focus</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="undoBtn" data-label="Undo Button">↶ Undo</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetBtn" data-label="Reset Button">Reset</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art vi-inspectable" data-subflag="canvasBlurDrag" data-label="Canvas Focus Guide & Brush"><span>Focus / Blur Canvas</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Drag guide or paint to blur</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Focus &amp; Depth</h4>
              <p class="vi-sub">Bokeh lens, tilt-shift, brush &amp; full blur.</p>

              <div class="vi-field-label"><span>Blur Mode</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="modeRadial" data-label="Bokeh Lens Mode"><strong>◎ Bokeh Lens</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="modeTiltShift" data-label="Tilt-Shift Mode"><strong>⌸ Tilt-Shift</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="modeBrush" data-label="Blur Brush Mode"><strong>🖌 Blur Brush</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="modeFull" data-label="Full Blur Mode"><strong>▦ Full Blur</strong></div>
              </div>

              <div class="vi-field-label"><span>Blur Style &amp; Effect</span></div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="typeGaussian" data-label="Simple Gaussian Blur"><strong>Simple</strong><small>Gaussian</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typePixelate" data-label="Pixelated Mosaic"><strong>Pixelated</strong><small>Mosaic</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeMotion" data-label="Motion Streak Blur"><strong>Motion</strong><small>Streak</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeZoom" data-label="Zoom Radial Spin"><strong>Zoom</strong><small>Radial Spin</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeFrosted" data-label="Frosted Glass Prism"><strong>Frosted</strong><small>Glass Prism</small></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="blurRadiusSlider" data-label="Blur Intensity Slider" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Blur Intensity</span><span>18px</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="focusAreaSlider" data-label="Sharp Focus Area Slider" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Sharp Focus Area</span><span>35%</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="guidesToggle" data-label="Show Focus Boundary Guidelines" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Boundary Guidelines</span><span>On</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Save & Download Button">Save &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Apply Blur Button">Apply Blur</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    batchEdit: {
      title: 'Batch Image Processor',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Viewing 1 of 5</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="compareBtn" data-label="Compare Original / Edited">⇄ Compare</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="saveSingleBtn" data-label="Save Active Photo">↓ Save</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearQueueBtn" data-label="Clear Batch Queue">✕</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Batch Preview (1 / 5)</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>5 Photos · 0.2 MB Total</strong><small>Queue Grid &amp; Dropzone</small></div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="loadSampleBtn" data-label="Load 5 Sample Photos">⚡ Sample</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="addPhotosBtn" data-label="Add Photos / ZIP">+ Add</button>
                </div>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Batch Configurations</h4>
              <p class="vi-sub">Scope, pipeline steps &amp; ZIP export.</p>

              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="scopeAll" data-label="All Images Scope Tab"><strong>All Images (5)</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="scopeSingle" data-label="This Image (#1) Scope Tab"><strong>This Image (#1)</strong></div>
              </div>

              <div class="vi-actions-col" style="gap:6px;margin-bottom:12px;">
                <div class="vi-input-box vi-inspectable" data-subflag="configCompress" data-label="Compress Image Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>◉ Compress Image</span><span>Active ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configResize" data-label="Resize Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>↗ Resize</span><span>Off ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configCrop" data-label="Crop & Aspect Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>⌗ Crop &amp; Aspect</span><span>Off ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configRotate" data-label="Rotate & Mirror Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>↻ Rotate &amp; Mirror</span><span>Off ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configAdjust" data-label="Lighting & Tone Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>☼ Lighting &amp; Tone</span><span>Off ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configFilters" data-label="Preset Styles Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>✧ Preset Styles</span><span>Off ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configBlur" data-label="Focus & Depth Step" style="justify-content:space-between;display:flex;padding:0 12px;"><span>◎ Focus &amp; Depth</span><span>Off ›</span></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="processAllBtn" data-label="Process All & Download ZIP" style="background:var(--accent,#d7f36a);color:#15170d;">⚡ Process All &amp; Download ZIP</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    upscale: {
      title: 'AI Image Upscaler',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>1254 × 1254 px</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="saveSingleBtn" data-label="Download Upscaled Photo">↓ Save</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearQueueBtn" data-label="Close & Clear Images">✕</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Original / Upscaled Split</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>AI Upscale Queue</strong><small>Before / After Comparison</small></div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Photo(s)">Replace</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="addPhotosBtn" data-label="+ Add Photos to Queue">+ Add</button>
                </div>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Upscale Factor</h4>
              <p class="vi-sub">Factor, AI model, backend &amp; format.</p>

              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:10px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="scale2x" data-label="2× Sharp Factor"><strong>2× Sharp</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="scale3x" data-label="3× Balanced Factor"><strong>3× Balanced</strong></div>
                <div class="vi-preset-card active vi-inspectable" data-subflag="scale4x" data-label="4× Ultra Factor"><strong>4× Ultra</strong></div>
              </div>

              <div class="vi-field-label" style="display:flex;justify-content:space-between;align-items:center;">
                <span>AI Model</span>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearCacheBtn" data-label="Clear Model Cache">Clear cache</button>
              </div>
              <div class="vi-actions-col" style="gap:6px;margin-bottom:10px;">
                <div class="vi-input-box vi-inspectable" data-subflag="modelFast" data-label="RealESRGAN Fast Model" style="justify-content:space-between;display:flex;padding:0 12px;"><span>RealESRGAN Fast</span><span>~4.9 MB</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="modelPhotoPro" data-label="RealESRGAN Photo Pro Model" style="justify-content:space-between;display:flex;padding:0 12px;"><span>RealESRGAN Photo Pro</span><span>~67 MB</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="modelAnime" data-label="RealESR-Anime v3 Model" style="justify-content:space-between;display:flex;padding:0 12px;"><span>RealESR-Anime v3</span><span>~2.5 MB</span></div>
              </div>

              <div class="vi-field-label"><span>Processing Mode</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="backendGpu" data-label="Fast GPU (WebGPU)"><strong>⚡ Fast GPU</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="backendCpu" data-label="Safe CPU (WASM)"><strong>⚙ Safe CPU</strong></div>
              </div>

              <div class="vi-field-label"><span>Output Format</span></div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="formatPng" data-label="PNG Output Format"><strong>PNG</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="formatJpeg" data-label="JPEG Output Format"><strong>JPEG</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="formatWebp" data-label="WebP Output Format"><strong>WebP</strong></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="upscaleRunBtn" data-label="Upscale Image Button">✦ Upscale Image</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    formatConverter: {
      title: 'Format Converter',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Preview</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Format Preview Canvas</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Raster Format Converter</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Format Converter</h4>
              <p class="vi-sub">Target format, quality &amp; background fill.</p>

              <div class="vi-field-label"><span>Target Format</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="fmtJpeg" data-label="JPG Format"><strong>JPG</strong><small>Universal</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtPng" data-label="PNG Format"><strong>PNG</strong><small>Lossless / Alpha</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtWebp" data-label="WEBP Format"><strong>WEBP</strong><small>Modern Web</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtAvif" data-label="AVIF Format"><strong>AVIF</strong><small>Next-Gen</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtHeic" data-label="HEIC Format"><strong>HEIC</strong><small>Apple Photos</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtSvg" data-label="SVG Format"><strong>SVG</strong><small>Vector XML</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtIco" data-label="ICO Format"><strong>ICO</strong><small>Favicon</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtBmp" data-label="BMP Format"><strong>BMP</strong><small>Bitmap RAW</small></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="qualitySlider" data-label="Compression Quality Slider & Chips" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Compression Quality</span><span>90%</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="bgColorPicker" data-label="Background Color Fill" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Background Fill</span><span>White / Black</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Convert & Download Button">Convert &amp; Download</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Apply in Workspace Button">Apply in Workspace</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    heicToJpg: {
      title: 'HEIC to JPG Converter',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Preview</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>HEIC Decoder Canvas</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>IMG_001.heic</strong><small>Apple HEIC/HEIF</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>HEIC to JPG Converter</h4>
              <p class="vi-sub">Output format &amp; JPG quality.</p>

              <div class="vi-field-label"><span>Output Format</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="fmtJpg" data-label="JPG Output Format"><strong>JPG</strong><small>Universal &amp; Compact</small></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtPng" data-label="PNG Output Format"><strong>PNG</strong><small>Lossless Quality</small></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="qualitySlider" data-label="JPG Output Quality Slider & Chips" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>JPG Output Quality</span><span>92%</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Convert & Download JPG Button">Convert &amp; Download JPG</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Open in PixKit Studio Button">Open in PixKit Studio</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    svgToPng: {
      title: 'SVG to PNG Rasterizer',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Preview</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Vector SVG Canvas</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>vector-logo.svg</strong><small>Scalable Vector</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>SVG to PNG Rasterizer</h4>
              <p class="vi-sub">Scale, custom size, fill &amp; format.</p>

              <div class="vi-field-label" style="display:flex;justify-content:space-between;align-items:center;">
                <span>Resolution Scale</span>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="demoSvgBtn" data-label="Use Demo SVG Button">Use Demo SVG</button>
              </div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:10px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="scale1x" data-label="1× Standard Scale"><strong>1×</strong></div>
                <div class="vi-preset-card active vi-inspectable" data-subflag="scale2x" data-label="2× Retina HD Scale"><strong>2×</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="scale3x" data-label="3× Ultra HD Scale"><strong>3×</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="scale4x" data-label="4× 4K Print Scale"><strong>4×</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="customSizeInputs" data-label="Custom Output Size (W × H)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Custom Output Size</span><span>1024 × 1024 px</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="bgFillOptions" data-label="Background Fill Options" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:10px;"><span>Background Fill</span><span>Transparent</span></div>

              <div class="vi-field-label"><span>Output Target Format</span></div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:12px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="fmtPng" data-label="PNG Output Format"><strong>PNG</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtWebp" data-label="WEBP Output Format"><strong>WEBP</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtJpg" data-label="JPG Output Format"><strong>JPG</strong></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Rasterize & Download Button">Rasterize &amp; Download PNG</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Open in PixKit Studio Button">Open in PixKit Studio</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    imageToIco: {
      title: 'Image to ICO Favicon',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Multi-Resolution Windows .ICO Favicon Simulation</span>
                <div class="vi-topbar-tools">
                  <span style="font-size:11px;color:#687061;font-weight:700;">Multi-Layer Binary</span>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Master Icon &amp; Browser Mockups</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>favicon.ico</strong><small>16px, 32px, 48px</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Image to ICO Generator</h4>
              <p class="vi-sub">Resolutions, bundle presets, fit mode &amp; HTML tag.</p>

              <div class="vi-field-label"><span>Bundled ICO Resolutions</span></div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:8px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="size16" data-label="16 × 16 Browser Tab"><strong>16 × 16</strong></div>
                <div class="vi-preset-card active vi-inspectable" data-subflag="size32" data-label="32 × 32 Retina Tab"><strong>32 × 32</strong></div>
                <div class="vi-preset-card active vi-inspectable" data-subflag="size48" data-label="48 × 48 Desktop Icon"><strong>48 × 48</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="size64" data-label="64 × 64 Windows HD"><strong>64 × 64</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="size128" data-label="128 × 128 App Icon"><strong>128 × 128</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="size256" data-label="256 × 256 Full HD Icon"><strong>256 × 256</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="bundlePresets" data-label="Bundle Presets (Standard / All / Single)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Bundle Presets</span><span>Standard / All / Single</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="fitMode" data-label="Fit Mode (Cover / Contain / Stretch)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Fit Mode (1:1)</span><span>Center Crop</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="copyHtmlBtn" data-label="Copy HTML Embed Tag Button" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>HTML Embed Tag</span><span>Copy Code</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Generate & Download favicon.ico">Generate &amp; Download favicon.ico</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="applyBtn" data-label="Open in PixKit Studio Button">Open in PixKit Studio</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    imageToBase64: {
      title: 'Image to Base64',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Base64 Data URI &amp; Code Snippet Studio</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="wrapLinesBtn" data-label="Wrap Lines Toggle">↩ Wrap</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="copyTopBtn" data-label="Copy Snippet (Topbar)">📋 Copy</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="downloadTxtTopBtn" data-label="Download .txt (Topbar)">⬇ .txt</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>data:image/png;base64,...</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>sample-photo.png</strong><small>Base64 encoder</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Image to Base64</h4>
              <p class="vi-sub">Snippet format, MIME type &amp; scale.</p>

              <div class="vi-field-label"><span>Code Snippet Format</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="typeDataUri" data-label="Data URI Format"><strong>Data URI</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeHtmlImg" data-label="HTML <img> Format"><strong>HTML &lt;img&gt;</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeCssBg" data-label="CSS Background Format"><strong>CSS Background</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeRaw" data-label="Raw Base64 Format"><strong>Raw Base64</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeMarkdown" data-label="Markdown Format"><strong>Markdown</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="typeJson" data-label="JSON Object Format"><strong>JSON Object</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="mimeTypes" data-label="MIME / Image Type (PNG / JPEG / WEBP)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>MIME Type</span><span>PNG / JPEG / WEBP</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="qualitySlider" data-label="Encoding Quality Slider" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Encoding Quality</span><span>85%</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="resolutionScale" data-label="Resolution Scale Chips" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Resolution Scale</span><span>Original / 800 / 400 / 200</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="copyBtn" data-label="Copy Base64 Snippet Button">📋 Copy Base64 Snippet</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="downloadTxtBtn" data-label="Download Snippet as .txt">⬇ Download Snippet as .txt</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    imageToPdf: {
      title: 'Images to PDF',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>PDF Document &amp; Print Sheet Simulation</span>
                <div class="vi-topbar-tools">
                  <span style="font-size:11px;color:#687061;font-weight:700;">ISO 32000 PDF</span>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>PDF Sheet Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>document.pdf</strong><small>A4 Portrait · 1 Page</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace Image Menu">Replace image ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Image to PDF Document</h4>
              <p class="vi-sub">Page size, orientation, margins, fit &amp; quality.</p>

              <div class="vi-input-box vi-inspectable" data-subflag="pageSize" data-label="Page Size (A4 / Letter / Legal / Auto)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Page Size</span><span>A4 / Letter / Legal / Auto</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="pageOrientation" data-label="Page Orientation (Auto / Portrait / Landscape)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Page Orientation</span><span>Auto / Portrait / Landscape</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="pageMargins" data-label="Page Margins (None / Small / Standard)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Page Margins</span><span>Small (10 mm)</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="imagePlacement" data-label="Image Placement (Contain / Cover / Original)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Image Placement</span><span>Fit to Page</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="pdfQuality" data-label="Image Quality in PDF (92% / 75%)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Image Quality</span><span>High Quality (92%)</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Generate & Download PDF Button">Generate &amp; Download PDF</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="previewTabBtn" data-label="Preview PDF in New Tab Button">Preview PDF in New Tab</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    batchConvert: {
      title: 'Batch Format Converter',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Viewing 1 of 5</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="compareBtn" data-label="Compare Original / Converted">⇄ Compare</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="saveSingleBtn" data-label="Save Active File">↓ Save</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearQueueBtn" data-label="Clear Queue">✕</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Batch Convert Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>Batch Convert Queue</strong><small>Images, SVGs, HEIC &amp; ZIP</small></div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="loadSampleBtn" data-label="Load 5 Sample Files">⚡ Sample</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="addFilesBtn" data-label="Add Files or ZIP">+ Add</button>
                </div>
              </div>
            </div>

            <div class="vi-settings-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <h4 style="margin:0;">Batch Conversions</h4>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetAllBtn" data-label="Reset All Conversions">↺ Reset</button>
              </div>
              <p class="vi-sub">Configure conversion pipelines for all files.</p>

              <div class="vi-actions-col" style="gap:8px;margin-bottom:14px;">
                <div class="vi-input-box vi-inspectable" data-subflag="configFormat" data-label="Target Format & Quality Pipeline" style="justify-content:space-between;display:flex;padding:0 12px;"><span>⇄ Target Format &amp; Quality</span><span>Active ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configSvg" data-label="SVG Vector Rasterizer Pipeline" style="justify-content:space-between;display:flex;padding:0 12px;"><span>⬡ SVG Vector Rasterizer</span><span>Active ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configPdf" data-label="Images to PDF Document Pipeline" style="justify-content:space-between;display:flex;padding:0 12px;"><span>📄 Images to PDF Document</span><span>Off ›</span></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="processAllBtn" data-label="Process & Download All (ZIP)">Process &amp; Download All (ZIP)</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    mergePdf: {
      title: 'Merge PDF',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Combine and reorder multiple PDF documents</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearAllBtn" data-label="Clear All PDFs">Clear All</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art vi-inspectable" data-subflag="samplePdfsBtn" data-label="Load 2 Sample PDFs"><span>PDF Merge List / Load Sample</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>2 PDF Documents Ready</strong><small>Reorder &amp; combine</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="addPdfsBtn" data-label="+ Add More PDFs">+ Add More PDFs ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Merge Settings</h4>
              <p class="vi-sub">Output filename &amp; merge actions.</p>

              <div class="vi-field-label"><span>Output PDF Filename</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="outputNameInput" data-label="Output PDF Filename Input" style="margin-bottom:14px;">merged_document.pdf</div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Merge & Download PDF Button">Merge &amp; Download PDF</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="previewTabBtn" data-label="Preview Merged PDF in New Tab">Preview Merged PDF in New Tab</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    pdfToImages: {
      title: 'PDF to Images',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Upload a PDF to extract pages as crisp images</span>
                <div class="vi-topbar-tools">
                  <span style="font-size:11px;color:#687061;font-weight:700;">PDF Rasterizer</span>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>PDF Pages Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>document.pdf</strong><small>Select a PDF file to extract</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Replace PDF Menu">Replace PDF ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Extraction Settings</h4>
              <p class="vi-sub">Format, DPI scale, quality &amp; page range.</p>

              <div class="vi-field-label"><span>Export Image Format</span></div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:10px;">
                <div class="vi-preset-card active vi-inspectable" data-subflag="fmtPng" data-label="PNG (Lossless)"><strong>PNG</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtJpg" data-label="JPG (Photo)"><strong>JPG</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="fmtWebp" data-label="WebP Format"><strong>WebP</strong></div>
              </div>

              <div class="vi-field-label"><span>Resolution Scale (DPI)</span></div>
              <div class="vi-preset-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:10px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="scale1x" data-label="1x Standard"><strong>1x</strong></div>
                <div class="vi-preset-card active vi-inspectable" data-subflag="scale2x" data-label="2x High Res (300 DPI)"><strong>2x</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="scale3x" data-label="3x Ultra (450 DPI)"><strong>3x</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="qualitySlider" data-label="Image Quality Slider" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Image Quality</span><span>92%</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="pageRangeOptions" data-label="Pages to Extract (All / Selected / Custom)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:12px;"><span>Pages to Extract</span><span>All / Selected / Custom</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadZipBtn" data-label="Download All as ZIP">Download All as ZIP</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="downloadSingleBtn" data-label="Download Selected Pages">Download Selected Pages</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="openStudioBtn" data-label="Open Page 1 in Studio Editor">Open Page 1 in Studio Editor</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    splitPdf: {
      title: 'Split PDF',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Select pages or ranges to split</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="selectHelpers" data-label="Page Selection Helpers (All / None / Odd / Even / Invert)">All / Odd / Even</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearAllBtn" data-label="Clear All">Clear All</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>PDF Page Selection Grid</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>document.pdf</strong><small>Interactive page selector</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Change PDF Menu">Change PDF ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Split Settings</h4>
              <p class="vi-sub">Split method, ranges &amp; output prefix.</p>

              <div class="vi-input-box vi-inspectable" data-subflag="splitMethod" data-label="Split Method Selector" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Split Method</span><span>Extract Selected</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="rangesInput" data-label="Custom Page Ranges / Chunk Size" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Ranges / Chunk Size</span><span>1-2, 3-5</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="outputPrefixInput" data-label="Output File Prefix Input" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Output Prefix</span><span>split_document</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Split & Download PDF">Split &amp; Download PDF</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="previewTabBtn" data-label="Preview Output PDF">Preview Output PDF</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    compressPdf: {
      title: 'Compress PDF',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Reduce PDF document size</span>
                <div class="vi-topbar-tools">
                  <span style="font-size:11px;color:#687061;font-weight:700;">Stream &amp; DPI Optimizer</span>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>PDF Compression Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>document.pdf</strong><small>Zero server uploads</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Change PDF Menu">Change PDF ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Compression Settings</h4>
              <p class="vi-sub">Level presets, quality, scale &amp; color mode.</p>

              <div class="vi-actions-col" style="gap:6px;margin-bottom:10px;">
                <div class="vi-input-box vi-inspectable" data-subflag="presetExtreme" data-label="Extreme Compression (~75-90% Smaller)" style="justify-content:space-between;display:flex;padding:0 12px;"><span>⚡ Extreme Compression</span><span>~75-90%</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="presetBalanced" data-label="Balanced (Recommended)" style="justify-content:space-between;display:flex;padding:0 12px;"><span>⚖ Balanced (Recommended)</span><span>~50-70%</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="presetHigh" data-label="High Quality (~25-45% Smaller)" style="justify-content:space-between;display:flex;padding:0 12px;"><span>💎 High Quality</span><span>~25-45%</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="presetCustom" data-label="Custom Settings (Manual)" style="justify-content:space-between;display:flex;padding:0 12px;"><span>⚙ Custom Settings</span><span>Manual</span></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="customControls" data-label="Custom Quality, Scale & Color Mode" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Custom Controls</span><span>Quality / DPI / Color</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="outputNameInput" data-label="Output PDF Filename Input" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Output Filename</span><span>compressed_document.pdf</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Compress & Download PDF">Compress &amp; Download PDF</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="previewTabBtn" data-label="Preview Compressed PDF in New Tab">Preview Compressed PDF in New Tab</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    rotatePdf: {
      title: 'Rotate PDF Pages',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Rotate individual or all PDF pages</span>
                <div class="vi-topbar-tools">
                  <span style="font-size:11px;color:#687061;font-weight:700;">100% Vector Lossless</span>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>PDF Page Rotation Grid</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>document.pdf</strong><small>Per-page &amp; batch rotate</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Change PDF Menu">Change PDF ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Rotate Settings</h4>
              <p class="vi-sub">Batch quick rotate, filter &amp; filename.</p>

              <div class="vi-field-label"><span>Batch Quick Rotate</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="rotateLeft90" data-label="90° Left"><strong>↺ 90° Left</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="rotateRight90" data-label="90° Right"><strong>↻ 90° Right</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="flip180" data-label="Flip 180°"><strong>⇄ Flip 180°</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="reset0" data-label="Reset 0°"><strong>⟲ Reset 0°</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="targetFilter" data-label="Rotate Target Filter (All / Odd / Even / First)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:8px;"><span>Rotate Target Filter</span><span>Apply to All Pages</span></div>
              <div class="vi-input-box vi-inspectable" data-subflag="outputNameInput" data-label="Output PDF Filename Input" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Output Filename</span><span>rotated_document.pdf</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Save & Download Rotated PDF">Save &amp; Download Rotated PDF</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="previewTabBtn" data-label="Preview in New Tab">Preview in New Tab</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    deletePdfPages: {
      title: 'Delete PDF Pages',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Click any page thumbnail or card button to mark for removal</span>
                <div class="vi-topbar-tools">
                  <span style="font-size:11px;color:#687061;font-weight:700;">Lossless Stream</span>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>PDF Page Removal Grid</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>document.pdf</strong><small>Select pages to remove</small></div>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="replaceBtn" data-label="Change PDF Menu">Change PDF ▾</button>
              </div>
            </div>

            <div class="vi-settings-card">
              <h4>Delete Settings</h4>
              <p class="vi-sub">Pages to delete, quick helpers &amp; filename.</p>

              <div class="vi-input-box vi-inspectable" data-subflag="pagesInput" data-label="Pages to Delete Input (e.g. 2, 4-6)" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:10px;"><span>Pages to Delete</span><span>e.g. 2, 4-6</span></div>

              <div class="vi-field-label"><span>Quick Delete Helpers</span></div>
              <div class="vi-preset-grid" style="margin-bottom:10px;">
                <div class="vi-preset-card vi-inspectable" data-subflag="delFirst" data-label="Delete First Page"><strong>Delete First Page</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="delLast" data-label="Delete Last Page"><strong>Delete Last Page</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="delOdd" data-label="Delete Odd Pages"><strong>Delete Odd Pages</strong></div>
                <div class="vi-preset-card vi-inspectable" data-subflag="delEven" data-label="Delete Even Pages"><strong>Delete Even Pages</strong></div>
              </div>

              <div class="vi-input-box vi-inspectable" data-subflag="outputNameInput" data-label="Output PDF Filename Input" style="justify-content:space-between;display:flex;padding:0 12px;margin-bottom:14px;"><span>Output Filename</span><span>edited_document.pdf</span></div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="downloadBtn" data-label="Remove Pages & Download PDF" style="background:#b91c1c;color:#fff;">Remove Pages &amp; Download PDF</button>
                <button type="button" class="vi-btn-secondary vi-inspectable" data-subflag="previewTabBtn" data-label="Preview Remaining Pages in New Tab">Preview Remaining Pages in New Tab</button>
              </div>
            </div>
          </div>
        `;
      }
    },
    batchPdf: {
      title: 'Batch PDF Processor',
      subtitle: 'Hover any control below to highlight it in red, then click to Block or Restore it.',
      render: function () {
        return `
          <div class="vi-workspace">
            <div class="vi-stage-card">
              <div class="vi-stage-topbar">
                <span>Viewing 1 of 3</span>
                <div class="vi-topbar-tools">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="fullscreenBtn" data-label="Full Screen Preview">⛶ Full Screen</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="saveSingleBtn" data-label="Save Active PDF">↓ Save</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="clearQueueBtn" data-label="Clear PDF Queue">✕</button>
                </div>
              </div>
              <div class="vi-stage-viewport">
                <div class="vi-sample-art"><span>Batch PDF Preview</span></div>
              </div>
              <div class="vi-stage-footer">
                <div class="vi-file-meta"><strong>3 PDFs</strong><small>Compress, export or watermark</small></div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="loadSampleBtn" data-label="Load Sample PDFs">⚡ Sample</button>
                  <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="addPdfsBtn" data-label="+ Add PDFs or ZIP">+ Add</button>
                </div>
              </div>
            </div>

            <div class="vi-settings-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <h4 style="margin:0;">Batch PDF Operations</h4>
                <button type="button" class="vi-mini-btn vi-inspectable" data-subflag="resetAllBtn" data-label="Reset PDF Operations">↺ Reset</button>
              </div>
              <p class="vi-sub">Actions apply across all queued PDF documents.</p>

              <div class="vi-actions-col" style="gap:8px;margin-bottom:14px;">
                <div class="vi-input-box vi-inspectable" data-subflag="configCompress" data-label="Compress PDFs Operation" style="justify-content:space-between;display:flex;padding:0 12px;"><span>◉ Compress PDFs</span><span>Active ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configToImages" data-label="PDFs to Images Operation" style="justify-content:space-between;display:flex;padding:0 12px;"><span>🖼 PDFs to Images</span><span>Off ›</span></div>
                <div class="vi-input-box vi-inspectable" data-subflag="configWatermark" data-label="Add Watermark Operation" style="justify-content:space-between;display:flex;padding:0 12px;"><span>◈ Add Watermark</span><span>Off ›</span></div>
              </div>

              <div class="vi-actions-col">
                <button type="button" class="vi-btn-primary vi-inspectable" data-subflag="processAllBtn" data-label="Process All & Download ZIP">⚡ Process All &amp; Download ZIP</button>
              </div>
            </div>
          </div>
        `;
      }
    }
  };

  let activeToolId = null;
  let activePlatform = 'web';
  let selectedSubFlag = null;

  function ensureSubFlagsPath(plat, toolId) {
    if (!window.__getEcosystemState) return {};
    const state = window.__getEcosystemState();
    if (!state) return {};
    if (!state.featureFlags) state.featureFlags = {};
    if (!state.featureFlags[plat]) state.featureFlags[plat] = {};
    if (!state.featureFlags[plat].subFlags) state.featureFlags[plat].subFlags = {};
    if (!state.featureFlags[plat].subFlags[toolId]) state.featureFlags[plat].subFlags[toolId] = {};
    return state.featureFlags[plat].subFlags[toolId];
  }

  function refreshInspectorState() {
    const body = document.getElementById('viModalBody');
    if (!body || !activeToolId) return;
    const subFlags = ensureSubFlagsPath(activePlatform, activeToolId);
    body.querySelectorAll('.vi-inspectable').forEach(el => {
      const key = el.getAttribute('data-subflag');
      const isBlocked = subFlags[key] === false;
      el.classList.toggle('vi-blocked', isBlocked);
    });
  }

  window.hasVisualInspector = function (toolId) {
    if (toolId === 'convertPdf') return !!VISUAL_LAYOUTS.imageToPdf;
    return !!VISUAL_LAYOUTS[toolId];
  };

  window.getBlockedSubFlagCount = function (plat, toolId) {
    const state = window.__getEcosystemState ? window.__getEcosystemState() : null;
    const map = state && state.featureFlags && state.featureFlags[plat] &&
      state.featureFlags[plat].subFlags && state.featureFlags[plat].subFlags[toolId];
    if (!map) return 0;
    return Object.values(map).filter(v => v === false).length;
  };

  window.openVisualInspector = function (toolId) {
    const resolvedId = toolId === 'convertPdf' ? 'imageToPdf' : toolId;
    const layout = VISUAL_LAYOUTS[resolvedId];
    if (!layout) return;
    activeToolId = resolvedId;
    activePlatform = window.currentFlagsPlatform || 'web';
    selectedSubFlag = null;

    const titleEl = document.getElementById('viModalTitle');
    const subEl = document.getElementById('viModalSub');
    const platBadge = document.getElementById('viPlatformBadge');
    const body = document.getElementById('viModalBody');
    const actionBar = document.getElementById('viActionBar');

    if (titleEl) titleEl.textContent = `${layout.title} — Visual Control`;
    if (subEl) subEl.textContent = layout.subtitle;
    if (platBadge) platBadge.textContent = activePlatform === 'mobile' ? '📱 Mobile App' : '🌐 Web Studio';
    if (actionBar) actionBar.style.display = 'none';
    if (body) {
      const innerHtml = layout.render();
      if (activePlatform === 'mobile') {
        body.innerHTML = `
          <div class="vi-mobile-stage-wrap">
            <div class="vi-mobile-frame">
              <div class="vi-mobile-notch"></div>
              <div class="vi-mobile-appbar">
                <span class="vi-mobile-back">← Tools</span>
                <strong class="vi-mobile-title">${layout.title}</strong>
                <span class="vi-mobile-actions">◐ ···</span>
              </div>
              <div class="vi-mobile-scroll">
                ${innerHtml}
              </div>
              <div class="vi-mobile-dock">
                <span>Home</span>
                <span class="active">Tools</span>
                <span>Files</span>
                <span>Settings</span>
              </div>
            </div>
          </div>
        `;
      } else {
        body.innerHTML = innerHtml;
      }
      bindInspectorEvents(body);
      refreshInspectorState();
    }

    document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
    const tab = document.getElementById('tab-visual-inspector');
    if (tab) tab.classList.add('active');
  };

  window.closeVisualInspector = function () {
    const hoverLabel = document.getElementById('viHoverLabel');
    if (hoverLabel) hoverLabel.style.display = 'none';
    activeToolId = null;
    selectedSubFlag = null;
    document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
    const flagsTab = document.getElementById('tab-flags');
    if (flagsTab) flagsTab.classList.add('active');
    if (window.renderFeatureFlagsUI) window.renderFeatureFlagsUI();
  };

  function bindInspectorEvents(container) {
    const hoverLabel = document.getElementById('viHoverLabel');

    container.querySelectorAll('.vi-inspectable').forEach(el => {
      el.addEventListener('mouseenter', (e) => {
        e.stopPropagation();
        el.classList.add('vi-hover-red');
        if (hoverLabel) {
          const rect = el.getBoundingClientRect();
          hoverLabel.textContent = el.getAttribute('data-label') || el.getAttribute('data-subflag');
          hoverLabel.style.left = `${Math.max(12, rect.left)}px`;
          hoverLabel.style.top = `${Math.max(12, rect.top - 28)}px`;
          hoverLabel.style.display = 'block';
        }
      });

      el.addEventListener('mouseleave', () => {
        el.classList.remove('vi-hover-red');
        if (hoverLabel) hoverLabel.style.display = 'none';
      });

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = el.getAttribute('data-subflag');
        const label = el.getAttribute('data-label') || key;
        selectedSubFlag = { key, label };
        showActionPopover(key, label);
      });
    });
  }

  function showActionPopover(key, label) {
    const bar = document.getElementById('viActionBar');
    const nameEl = document.getElementById('viSelectedName');
    const toggleBtn = document.getElementById('viToggleSubFlagBtn');
    if (!bar || !nameEl || !toggleBtn) return;

    const subFlags = ensureSubFlagsPath(activePlatform, activeToolId);
    const isBlocked = subFlags[key] === false;

    nameEl.textContent = label;
    if (isBlocked) {
      toggleBtn.textContent = '✓ Unblock / Restore Option';
      toggleBtn.className = 'vi-action-restore';
    } else {
      toggleBtn.textContent = '🚫 Flag / Block Option';
      toggleBtn.className = 'vi-action-block';
    }
    bar.style.display = 'flex';
  }

  window.toggleSelectedSubFlag = function () {
    if (!activeToolId || !selectedSubFlag) return;
    const subFlags = ensureSubFlagsPath(activePlatform, activeToolId);
    const currentlyBlocked = subFlags[selectedSubFlag.key] === false;
    if (currentlyBlocked) {
      delete subFlags[selectedSubFlag.key];
    } else {
      subFlags[selectedSubFlag.key] = false;
    }
    refreshInspectorState();
    showActionPopover(selectedSubFlag.key, selectedSubFlag.label);
    if (window.saveEcosystemState) window.saveEcosystemState();
  };
})();
