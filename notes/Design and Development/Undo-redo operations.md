# A classification of undo-redo operations

## **1. Choice of undo-redo information to preserve**

Quick summary:

There are two axes that tell us what information is preserved for undo and redo (and not whether it's a good choice to implement). We are only talking about exact state reconstruction here. We only consider exactly reconstructing a target state from a reference state.

Axis 1: The direction of the target state reconstruction: forwards, backwards or using direct retrieval
Axis 2: The information efficiency of the stored undo operations: 
- Only the necessary information for exact reconstruction
- Overhead, metadata, information not needed for exact reconstruction
- Redundant information, already present in the reference state.

>Notation: 
> The state $X_t$ is the state of the system after $t$ operations. This means the initial state is $X_0$.
### 1.1 Direction of target state reconstruction:
  
- Forward reconstruction: You can reconstruct the target state $X_t$ from an earlier reference state $X_r$  ($r<t)$, by applying the operations or diffs forwards.
- Backwards reconstruction: You can recover the target state $X_t$ from a later reference state $X_r$ ($r>t$) , by applying the inverse operations or diffs backwards.
- Direct retrieval: You can load the target state $X_t$ as the fully preserved state ( if you really want $X_{ref}$ is just some constant without information).
###   1.2 Exploitation of *mutual information* (in the entropy sense).

Concretely, there are several approaches that we can take:

Preserve the state fully before and/or after each operation.
Rely on the already existing information in the reference state, and store only the modified object/field/diff for each operation.
Only store the absolute minimum information needed to execute the operation deterministically forwards.
Only store the absolute minimum information  needed to execute the operation deterministically backwards.

Abstract:
All the above ways can be represented by an information model. 

> Below, entropy is evaluated relative to the information already available to the reconstruction algorithm, excluding the additional information explicitly preserved for undo/redo. The entropies are defined over a probability distribution of possible system states and operations, rather than over one particular execution.

The entropy of the state $X_{t}$ is $H(X_t)$.
Define the _introduced information_ of the operation $X_{t} \rightarrow X_{t+1}$  as $H(X_{t+1}|X_{t})$ (the conditional entropy of the state $X_{t+1}$ conditioned on $X_t$).
Define the _information lost_ by the operation $X_{t} \rightarrow X_{t+1}$ . as $H(X_{t}|X_{t+1})$ ( the conditional entropy of the state $X_{t}$ conditioned on $X_{t+1}$).


To enable exact reconstruction of previous (or subsequent) states, we may need to store some undo (reconstruction) information $U_t$. 
If we preserve undo information $U_t$ next to the state to undo $X_{t+1}$, it must satisfy $H(X_t|X_{t+1},U_t) =0$ for exact reconstruction. This gives a lower bound on the information $U_t$ must contain, and it can be shown that $H(U_t)\geq H(U_t|X_{t+1})\geq H(X_{t}|X_{t+1})$ . The undo information can be shown to decompose as $H(U_t)=H(X_t|X_{t+1})+H(U_t|X_{t},X_{t+1}) + I(U_t;X_{t+1})$ This also generalizes to redo and longer timescales. This is left for the reader (hello me from the future).

The information content of the stored undo information can be defined as (now $U$ is the undo information for reconstructing target state $X_{tar}$ from $X_{ref}$):  
$$P:=H(U)=H(X_{tar}|X_{ref})+(1-\alpha) I(X_{tar};X_{ref}) =H(X_{tar}|X_{ref})+H(U|X_{tar},X_{ref}) + I(U;X_{ref})$$  where $I(A;B)$ is the mutual information.  
Here $\alpha$ can be seen as a coefficient capturing the information efficiency. It can vary between operations and reference states. It can be written as
$$\alpha =1- \frac{H(U|X_{tar},X_{ref}) + I(U;X_{ref})}{I(X_{tar};X_{ref})}=\frac{H(X_{tar})-H(U)}{I(X_{tar};X_{ref})}$$
> Note that $\alpha$ can be negative $H(U)>H(X_{tar})$, is bounded above by 1, and is undefined when the mutual information $I(X_{tar};X_{ref})$ is zero. 

As an example, preserving the full state $X_t$ after each operation, is equal to $P=H(X_{target})=H(X_{target}|X_{reference})+ I(X_{target};X_{reference})$, meaning $\alpha=0$ .
Implementations based on partial snapshots, forward and inverse functions (input arguments forwards, lost information backwards) can achieve $\alpha > 0$ depending on the efficiency of the representation. The theorectical lower bound corresponds to $\alpha=1$ and it would mean $P=H(X_{target})-I(X_{target};X_{reference}) = H(X_{target}|X_{reference})$

When considering a single time step: the direction of the undo-operation would determine if $X_{reference}=X_{t+1}$ (backwards operation) or $X_{reference}=X_{t-1}$ (forwards operation).

### 1.3 Other cool facts

Note 1: $H(X_{t+1}|X_{t}) - H(X_{t}|X_{t+1}) = H(X_{t+1})-H(X_t)$ . Which means that the change in entropy between two states, can be found by finding the introduced information by the forward operation minus the information lost by that forward operation. This also means that an entropy change of 0 does not mean a reversible operation.

Note 2: Conditional entropy is a theoretical lower bound on average information requirements. Practical storage might introduce overhead, metadata and other data to reduce computational costs.

Note 3: this can be extended to multiple reference states $\{X_{r1},X_{r2},X_{r3}\}$ with varying directions of computation $r_i >t \vee r_i<t$ . This is left for the reader.