/**
 * VISÃO — E187: visualização em tela cheia de um canal do NVR.
 *
 * Extraída de `NvrDetailPage`; o modo patrulha (auto-ciclo), a navegação por
 * teclado e a barra de progresso continuam iguais — só o estado agora vem por
 * props.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Video, VideoOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { CycleSeconds, NvrChannelRow } from './nvrTypes';

export interface NvrChannelFullscreenProps {
  channel: NvrChannelRow;
  navList: NvrChannelRow[];
  cycleSeconds: CycleSeconds;
  cyclePaused: boolean;
  cycleProgress: number;
  statusBadge: (status: string | null) => ReactNode;
  onCycleSecondsChange: (value: CycleSeconds) => void;
  onToggleCyclePaused: () => void;
  onCyclePausedChange: (paused: boolean) => void;
  onClose: () => void;
  onNavigate: (delta: number) => void;
}

export function NvrChannelFullscreen({
  channel: fullscreenChannel,
  navList,
  cycleSeconds,
  cyclePaused,
  cycleProgress,
  statusBadge,
  onCycleSecondsChange,
  onToggleCyclePaused,
  onCyclePausedChange,
  onClose,
  onNavigate,
}: NvrChannelFullscreenProps) {
  const total = navList.length;
  const curIdx = navList.findIndex((c) => c.id === fullscreenChannel.id);
  return (


<
d
i
v





c
l
a
s
s
N
a
m
e
=
"
f
i
x
e
d

i
n
s
e
t
-
0

z
-
5
0

f
l
e
x

i
t
e
m
s
-
c
e
n
t
e
r

j
u
s
t
i
f
y
-
c
e
n
t
e
r

b
g
-
b
a
c
k
g
r
o
u
n
d
/
9
5

p
-
4

b
a
c
k
d
r
o
p
-
b
l
u
r
"





r
o
l
e
=
"
d
i
a
l
o
g
"





a
r
i
a
-
m
o
d
a
l
=
"
t
r
u
e
"





a
r
i
a
-
l
a
b
e
l
=
{
`
C
a
n
a
l

$
{
f
u
l
l
s
c
r
e
e
n
C
h
a
n
n
e
l
.
c
h
a
n
n
e
l
_
n
u
m
b
e
r

?
?

'
'
}

e
m

t
e
l
a

c
h
e
i
a
`
}





o
n
C
l
i
c
k
=
{
o
n
C
l
o
s
e
}



>





<
d
i
v







c
l
a
s
s
N
a
m
e
=
"
r
e
l
a
t
i
v
e

w
-
f
u
l
l

m
a
x
-
w
-
6
x
l

a
s
p
e
c
t
-
v
i
d
e
o

o
v
e
r
f
l
o
w
-
h
i
d
d
e
n

r
o
u
n
d
e
d
-
x
l

b
o
r
d
e
r

b
g
-
m
u
t
e
d

s
h
a
d
o
w
-
2
x
l
"







o
n
C
l
i
c
k
=
{
(
e
)

=
>

e
.
s
t
o
p
P
r
o
p
a
g
a
t
i
o
n
(
)
}







o
n
M
o
u
s
e
E
n
t
e
r
=
{
(
)

=
>

o
n
C
y
c
l
e
P
a
u
s
e
d
C
h
a
n
g
e
(
t
r
u
e
)
}







o
n
M
o
u
s
e
L
e
a
v
e
=
{
(
)

=
>

o
n
C
y
c
l
e
P
a
u
s
e
d
C
h
a
n
g
e
(
f
a
l
s
e
)
}





>







<
d
i
v

c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

i
n
s
e
t
-
0

f
l
e
x

i
t
e
m
s
-
c
e
n
t
e
r

j
u
s
t
i
f
y
-
c
e
n
t
e
r
"
>









{
f
u
l
l
s
c
r
e
e
n
C
h
a
n
n
e
l
.
s
t
a
t
u
s

=
=
=

'
o
n
l
i
n
e
'

?

(











<
V
i
d
e
o

c
l
a
s
s
N
a
m
e
=
"
h
-
2
0

w
-
2
0

t
e
x
t
-
m
u
t
e
d
-
f
o
r
e
g
r
o
u
n
d
/
6
0
"

a
r
i
a
-
h
i
d
d
e
n

/
>









)

:

(











<
V
i
d
e
o
O
f
f

c
l
a
s
s
N
a
m
e
=
"
h
-
2
0

w
-
2
0

t
e
x
t
-
d
e
s
t
r
u
c
t
i
v
e
/
5
0
"

a
r
i
a
-
h
i
d
d
e
n

/
>









)
}







<
/
d
i
v
>







<
d
i
v

c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

t
o
p
-
3

l
e
f
t
-
3

f
l
e
x

i
t
e
m
s
-
c
e
n
t
e
r

g
a
p
-
2
"
>









<
B
a
d
g
e

v
a
r
i
a
n
t
=
"
s
e
c
o
n
d
a
r
y
"

c
l
a
s
s
N
a
m
e
=
"
f
o
n
t
-
m
o
n
o
"
>











C
H

{
f
u
l
l
s
c
r
e
e
n
C
h
a
n
n
e
l
.
c
h
a
n
n
e
l
_
n
u
m
b
e
r

?
?

'
—
'
}









<
/
B
a
d
g
e
>









{
s
t
a
t
u
s
B
a
d
g
e
(
f
u
l
l
s
c
r
e
e
n
C
h
a
n
n
e
l
.
s
t
a
t
u
s
)
}









{
t
o
t
a
l

>

1

&
&

(











<
B
a
d
g
e

v
a
r
i
a
n
t
=
"
o
u
t
l
i
n
e
"

c
l
a
s
s
N
a
m
e
=
"
f
o
n
t
-
m
o
n
o

t
e
x
t
-
x
s
"
>













{
c
u
r
I
d
x

+

1
}
/
{
t
o
t
a
l
}











<
/
B
a
d
g
e
>









)
}







<
/
d
i
v
>







<
d
i
v

c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

t
o
p
-
3

r
i
g
h
t
-
3

f
l
e
x

g
a
p
-
2

i
t
e
m
s
-
c
e
n
t
e
r
"
>









{
t
o
t
a
l

>

1

&
&

(











<
T
o
g
g
l
e
G
r
o
u
p













t
y
p
e
=
"
s
i
n
g
l
e
"













s
i
z
e
=
"
s
m
"













v
a
l
u
e
=
{
S
t
r
i
n
g
(
c
y
c
l
e
S
e
c
o
n
d
s
)
}













o
n
V
a
l
u
e
C
h
a
n
g
e
=
{
(
v
)

=
>

{















i
f

(
!
v
)

r
e
t
u
r
n
;















c
o
n
s
t

n

=

N
u
m
b
e
r
(
v
)
;















i
f

(
n

=
=
=

0

|
|

n

=
=
=

5

|
|

n

=
=
=

1
0

|
|

n

=
=
=

3
0
)

o
n
C
y
c
l
e
S
e
c
o
n
d
s
C
h
a
n
g
e
(
n

a
s

C
y
c
l
e
S
e
c
o
n
d
s
)
;













}
}













a
r
i
a
-
l
a
b
e
l
=
"
A
u
t
o
-
c
i
c
l
o

d
e

c
a
n
a
i
s
"













c
l
a
s
s
N
a
m
e
=
"
b
g
-
b
a
c
k
g
r
o
u
n
d
/
8
0

r
o
u
n
d
e
d
-
m
d
"











>













<
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m

v
a
l
u
e
=
"
0
"

a
r
i
a
-
l
a
b
e
l
=
"
S
e
m

c
i
c
l
o
"
>















O
f
f













<
/
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m
>













<
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m

v
a
l
u
e
=
"
5
"
>
5
s
<
/
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m
>













<
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m

v
a
l
u
e
=
"
1
0
"
>
1
0
s
<
/
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m
>













<
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m

v
a
l
u
e
=
"
3
0
"
>
3
0
s
<
/
T
o
g
g
l
e
G
r
o
u
p
I
t
e
m
>











<
/
T
o
g
g
l
e
G
r
o
u
p
>









)
}









{
t
o
t
a
l

>

1

&
&

c
y
c
l
e
S
e
c
o
n
d
s

>

0

&
&

(











<
>













<
s
p
a
n















c
l
a
s
s
N
a
m
e
=
"
i
n
l
i
n
e
-
f
l
e
x

i
t
e
m
s
-
c
e
n
t
e
r

r
o
u
n
d
e
d
-
m
d

b
g
-
b
a
c
k
g
r
o
u
n
d
/
8
0

p
x
-
2

p
y
-
1

t
e
x
t
-
x
s

f
o
n
t
-
m
o
n
o

t
a
b
u
l
a
r
-
n
u
m
s

t
e
x
t
-
f
o
r
e
g
r
o
u
n
d
"















a
r
i
a
-
l
i
v
e
=
"
p
o
l
i
t
e
"















t
i
t
l
e
=
{

















c
y
c
l
e
P
a
u
s
e
d



















?

'
P
a
t
r
u
l
h
a

p
a
u
s
a
d
a
'



















:

'
T
e
m
p
o

r
e
s
t
a
n
t
e

a
t
é

o

p
r
ó
x
i
m
o

c
a
n
a
l
'















}













>















{
c
y
c
l
e
P
a
u
s
e
d

















?

'
⏸

p
a
u
s
a
d
o
'

















:

`
$
{
M
a
t
h
.
m
a
x
(
1
,

M
a
t
h
.
c
e
i
l
(
c
y
c
l
e
S
e
c
o
n
d
s

*

(
1

-

c
y
c
l
e
P
r
o
g
r
e
s
s
)
)
)
}
s
`
}













<
/
s
p
a
n
>













<
B
u
t
t
o
n















s
i
z
e
=
"
s
m
"















v
a
r
i
a
n
t
=
"
s
e
c
o
n
d
a
r
y
"















o
n
C
l
i
c
k
=
{
o
n
T
o
g
g
l
e
C
y
c
l
e
P
a
u
s
e
d
}















a
r
i
a
-
l
a
b
e
l
=
{

















c
y
c
l
e
P
a
u
s
e
d

?

'
R
e
t
o
m
a
r

m
o
d
o

p
a
t
r
u
l
h
a
'

:

'
P
a
u
s
a
r

m
o
d
o

p
a
t
r
u
l
h
a
'















}















t
i
t
l
e
=
{
c
y
c
l
e
P
a
u
s
e
d

?

'
R
e
t
o
m
a
r

p
a
t
r
u
l
h
a

(
P
)
'

:

'
P
a
u
s
a
r

p
a
t
r
u
l
h
a

(
P
)
'
}















c
l
a
s
s
N
a
m
e
=
"
g
a
p
-
1
"













>















{
c
y
c
l
e
P
a
u
s
e
d

?

(

















<
P
l
a
y

c
l
a
s
s
N
a
m
e
=
"
h
-
4

w
-
4
"

/
>















)

:

(

















<
P
a
u
s
e

c
l
a
s
s
N
a
m
e
=
"
h
-
4

w
-
4
"

/
>















)
}















<
s
p
a
n

c
l
a
s
s
N
a
m
e
=
"
h
i
d
d
e
n

s
m
:
i
n
l
i
n
e
"
>

















{
c
y
c
l
e
P
a
u
s
e
d

?

'
R
e
t
o
m
a
r
'

:

'
P
a
u
s
a
r
'
}















<
/
s
p
a
n
>













<
/
B
u
t
t
o
n
>











<
/
>









)
}










<
B
u
t
t
o
n

a
s
C
h
i
l
d

s
i
z
e
=
"
s
m
"

v
a
r
i
a
n
t
=
"
s
e
c
o
n
d
a
r
y
"
>











<
L
i
n
k

t
o
=
{
`
/
c
a
m
e
r
a
s
/
$
{
f
u
l
l
s
c
r
e
e
n
C
h
a
n
n
e
l
.
i
d
}
`
}
>
A
b
r
i
r

c
a
n
a
l
<
/
L
i
n
k
>









<
/
B
u
t
t
o
n
>









<
B
u
t
t
o
n

s
i
z
e
=
"
s
m
"

v
a
r
i
a
n
t
=
"
s
e
c
o
n
d
a
r
y
"

o
n
C
l
i
c
k
=
{
o
n
C
l
o
s
e
}
>











F
e
c
h
a
r









<
/
B
u
t
t
o
n
>







<
/
d
i
v
>







{
t
o
t
a
l

>

1

&
&

(









<
>











<
b
u
t
t
o
n













t
y
p
e
=
"
b
u
t
t
o
n
"













o
n
C
l
i
c
k
=
{
(
)

=
>

o
n
N
a
v
i
g
a
t
e
(
-
1
)
}













c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

l
e
f
t
-
3

t
o
p
-
1
/
2

-
t
r
a
n
s
l
a
t
e
-
y
-
1
/
2

r
o
u
n
d
e
d
-
f
u
l
l

b
g
-
b
a
c
k
g
r
o
u
n
d
/
8
0

p
-
2

h
o
v
e
r
:
b
g
-
b
a
c
k
g
r
o
u
n
d

f
o
c
u
s
-
v
i
s
i
b
l
e
:
o
u
t
l
i
n
e
-
n
o
n
e

f
o
c
u
s
-
v
i
s
i
b
l
e
:
r
i
n
g
-
2

f
o
c
u
s
-
v
i
s
i
b
l
e
:
r
i
n
g
-
r
i
n
g
"













a
r
i
a
-
l
a
b
e
l
=
"
C
a
n
a
l

a
n
t
e
r
i
o
r
"











>













<
C
h
e
v
r
o
n
L
e
f
t

c
l
a
s
s
N
a
m
e
=
"
h
-
6

w
-
6
"

a
r
i
a
-
h
i
d
d
e
n

/
>











<
/
b
u
t
t
o
n
>











<
b
u
t
t
o
n













t
y
p
e
=
"
b
u
t
t
o
n
"













o
n
C
l
i
c
k
=
{
(
)

=
>

o
n
N
a
v
i
g
a
t
e
(
1
)
}













c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

r
i
g
h
t
-
3

t
o
p
-
1
/
2

-
t
r
a
n
s
l
a
t
e
-
y
-
1
/
2

r
o
u
n
d
e
d
-
f
u
l
l

b
g
-
b
a
c
k
g
r
o
u
n
d
/
8
0

p
-
2

h
o
v
e
r
:
b
g
-
b
a
c
k
g
r
o
u
n
d

f
o
c
u
s
-
v
i
s
i
b
l
e
:
o
u
t
l
i
n
e
-
n
o
n
e

f
o
c
u
s
-
v
i
s
i
b
l
e
:
r
i
n
g
-
2

f
o
c
u
s
-
v
i
s
i
b
l
e
:
r
i
n
g
-
r
i
n
g
"













a
r
i
a
-
l
a
b
e
l
=
"
P
r
ó
x
i
m
o

c
a
n
a
l
"











>













<
C
h
e
v
r
o
n
R
i
g
h
t

c
l
a
s
s
N
a
m
e
=
"
h
-
6

w
-
6
"

a
r
i
a
-
h
i
d
d
e
n

/
>











<
/
b
u
t
t
o
n
>









<
/
>







)
}







<
d
i
v

c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

b
o
t
t
o
m
-
0

i
n
s
e
t
-
x
-
0

b
g
-
g
r
a
d
i
e
n
t
-
t
o
-
t

f
r
o
m
-
b
a
c
k
g
r
o
u
n
d
/
9
0

t
o
-
t
r
a
n
s
p
a
r
e
n
t

p
-
4

f
l
e
x

i
t
e
m
s
-
e
n
d

j
u
s
t
i
f
y
-
b
e
t
w
e
e
n

g
a
p
-
2
"
>









<
p

c
l
a
s
s
N
a
m
e
=
"
t
e
x
t
-
b
a
s
e

f
o
n
t
-
m
e
d
i
u
m

t
r
u
n
c
a
t
e
"
>
{
f
u
l
l
s
c
r
e
e
n
C
h
a
n
n
e
l
.
n
a
m
e
}
<
/
p
>









<
p

c
l
a
s
s
N
a
m
e
=
"
t
e
x
t
-
x
s

t
e
x
t
-
m
u
t
e
d
-
f
o
r
e
g
r
o
u
n
d

h
i
d
d
e
n

s
m
:
b
l
o
c
k
"
>











←

/

→

n
a
v
e
g
a
r

·

E
s
c

f
e
c
h
a
r

·

C

a
l
t
e
r
n
a
r

i
n
t
e
r
v
a
l
o











{
c
y
c
l
e
S
e
c
o
n
d
s

>

0













?

c
y
c
l
e
P
a
u
s
e
d















?

'

·

c
i
c
l
o

p
a
u
s
a
d
o

(
E
s
p
a
ç
o
/
P

r
e
t
o
m
a
r
)
'















:

'

·

E
s
p
a
ç
o
/
P

p
a
u
s
a
r

·

p
a
s
s
e

o

m
o
u
s
e

p
a
r
a

p
a
u
s
a
r
'













:

'
'
}









<
/
p
>







<
/
d
i
v
>







{
c
y
c
l
e
S
e
c
o
n
d
s

>

0

&
&

t
o
t
a
l

>

1

&
&

(









<
d
i
v











c
l
a
s
s
N
a
m
e
=
"
a
b
s
o
l
u
t
e

b
o
t
t
o
m
-
0

i
n
s
e
t
-
x
-
0

h
-
1

b
g
-
p
r
i
m
a
r
y
/
8
0

t
r
a
n
s
i
t
i
o
n
-
[
w
i
d
t
h
]

d
u
r
a
t
i
o
n
-
1
0
0

e
a
s
e
-
l
i
n
e
a
r
"











s
t
y
l
e
=
{
{

w
i
d
t
h
:

`
$
{
M
a
t
h
.
r
o
u
n
d
(
(
c
y
c
l
e
P
a
u
s
e
d

?

0

:

c
y
c
l
e
P
r
o
g
r
e
s
s
)

*

1
0
0
)
}
%
`

}
}











a
r
i
a
-
h
i
d
d
e
n









/
>







)
}





<
/
d
i
v
>



<
/
d
i
v
>
  );
}
