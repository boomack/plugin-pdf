call boom panel layout default "%~dp0DemoLayout.yaml"
call boom display -f "%~dp0DemoDoc.pdf" -l default/a -o renderer=pdf -o scale=cover
call boom display -f "%~dp0DemoDoc.pdf" -l default/b -o renderer=pdf -o scale=cover
