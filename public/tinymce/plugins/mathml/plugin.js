/**
 * TinyMCE plugin for MathML support
 */
(function () {
  'use strict';
  
  const global = tinymce.util.Tools.resolve('tinymce.PluginManager');

  const register = function (editor) {
    editor.ui.registry.addButton('mathml', {
      icon: 'character-count',
      tooltip: 'Chèn công thức toán học',
      onAction: function () {
        const initialValue = '<math xmlns="http://www.w3.org/1998/Math/MathML">\n' +
                             '  <mrow>\n' +
                             '    <mi>x</mi>\n' +
                             '    <mo>=</mo>\n' +
                             '    <mfrac>\n' +
                             '      <mrow>\n' +
                             '        <mo>-</mo>\n' +
                             '        <mi>b</mi>\n' +
                             '        <mo>±</mo>\n' +
                             '        <msqrt>\n' +
                             '          <msup>\n' +
                             '            <mi>b</mi>\n' +
                             '            <mn>2</mn>\n' +
                             '          </msup>\n' +
                             '          <mo>-</mo>\n' +
                             '          <mn>4</mn>\n' +
                             '          <mi>a</mi>\n' +
                             '          <mi>c</mi>\n' +
                             '        </msqrt>\n' +
                             '      </mrow>\n' +
                             '      <mrow>\n' +
                             '        <mn>2</mn>\n' +
                             '        <mi>a</mi>\n' +
                             '      </mrow>\n' +
                             '    </mfrac>\n' +
                             '  </mrow>\n' +
                             '</math>';

        editor.windowManager.open({
          title: 'Chèn công thức toán học (MathML)',
          body: {
            type: 'panel',
            items: [
              {
                type: 'textarea',
                name: 'mathml',
                label: 'MathML Code',
                inputMode: 'text'
              },
              {
                type: 'htmlpanel',
                html: '<p>Nhập công thức dưới dạng MathML hoặc sử dụng công cụ tạo MathML trực tuyến.</p>' +
                      '<p>Truy cập <a href="https://www.mathtowebonline.com/" target="_blank">MathToWeb</a> hoặc ' +
                      '<a href="https://mathml.cloudformatter.com/MathML.aspx" target="_blank">MathML Editor</a> để tạo công thức.</p>'
              }
            ]
          },
          initialData: {
            mathml: initialValue
          },
          buttons: [
            {
              type: 'cancel',
              text: 'Hủy'
            },
            {
              type: 'submit',
              text: 'Chèn',
              primary: true
            }
          ],
          onSubmit: function (api) {
            const data = api.getData();
            editor.insertContent(data.mathml);
            api.close();
          }
        });
      }
    });
  };

  const Plugin = function () {
    global.add('mathml', function (editor) {
      register(editor);
      
      // Thêm CSS để hiển thị MathML
      editor.on('init', function() {
        const style = document.createElement('style');
        style.innerHTML = `
          math {
            display: inline-block;
            border: 1px solid #ddd;
            padding: 4px;
            background-color: #f9f9f9;
          }
        `;
        editor.getDoc().head.appendChild(style);
      });
      
      return {
        getMetadata: function () {
          return {
            name: 'MathML',
            url: 'https://www.tinymce.com/docs/plugins/mathml'
          };
        }
      };
    });
  };

  Plugin();
})();