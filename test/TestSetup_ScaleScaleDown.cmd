call boom panel layout default "%~dp0DemoLayout.yaml"
call boom display -f "%~dp0SmallPage.pdf" -l default/a -o renderer=pdf -o scale=scale-down
call boom display -f "%~dp0SmallPage.pdf" -l default/b -o renderer=pdf -o scale=scale-down
