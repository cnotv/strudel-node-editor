---
sidebar_position: 34
---

# Making your own machines and racks

The Sets panel lists the machines that ship with the editor under Built in and the ones you made under My sets. Everything you make is kept in this browser and can be moved to another one as a file.

## Build a machine

1. Open Sets and press New machine.
2. Type a name and pick a finish: cream, metal or teal.
3. Search the function list and press a function to give it a knob. Each knob has a label, a minimum, a maximum, a default and a curve. Use a log curve for frequencies, which the ear hears in ratios. A log curve needs a minimum above zero.
4. The faceplate on the left and the code under it update as you go. Press Save set.

A machine you make is an effect: it writes one call per knob onto the pattern cabled into it. Press Add on its card to put it on the canvas. Edit changes the machine, and Delete removes it. A node of a deleted machine stays on the canvas and passes the sound through unchanged, so the patch is not lost.

Code written with the same calls reads back as your machine while it exists. When several machines fit, the one that explains the most calls wins, and a built in machine wins a tie.

## Save a rack

Select two or more nodes on the canvas, for example with Shift and a drag, and press Save as rack in the bar that appears. Name it. Adding the rack from My sets places all its nodes and the cables between them, with fresh names, so you can place it as often as you like.

## Share a set

Export on a card downloads one JSON file. Import set reads one back. A file is checked before anything is added:

- it is limited in size;
- a knob can only be bound to a function from the Strudel function list;
- a rack from a file is left out when it holds a node that writes raw text into code (Code, Mask, Struct, Effect, Function, Arrange and Slow), so a set you import can never run code you did not write.

A machine whose id is already taken is imported under a new id, and the racks in the same file follow it.

![The set builder with a live faceplate](/img/machine-nodes/set-builder.png)
