const pair=(Python,cpp)=>({Python,'C++':cpp});
export const examples={
'binary-search':pair(`def search(a, target):
    lo, hi = 0, len(a)-1
    while lo <= hi:
        m = (lo+hi)//2
        if a[m] == target: return m
        if a[m] < target: lo = m+1
        else: hi = m-1
    return -1`,`int search(const vector<int>& a, int t) {
    int l=0,r=int(a.size())-1;
    while(l<=r) {
        int m=l+(r-l)/2;
        if(a[m]==t) return m;
        if(a[m]<t) l=m+1; else r=m-1;
    }
    return -1;
}`),
'linear-search':pair(`def search(a, target):
    for i, x in enumerate(a):
        if x == target: return i
    return -1`,`int search(const vector<int>& a,int t){
    for(int i=0;i<int(a.size());i++)
        if(a[i]==t) return i;
    return -1;
}`),
'bubble-sort':pair(`def sort(a):
    for i in range(len(a)-1):
        for j in range(len(a)-i-1):
            if a[j]>a[j+1]:
                a[j],a[j+1]=a[j+1],a[j]
    return a`,`void sort(vector<int>& a){
    for(int i=0;i<int(a.size())-1;i++)
        for(int j=0;j<int(a.size())-i-1;j++)
            if(a[j]>a[j+1]) swap(a[j],a[j+1]);
}`),
'selection-sort':pair(`def sort(a):
    for i in range(len(a)-1):
        m=min(range(i,len(a)),key=lambda j:a[j])
        a[i],a[m]=a[m],a[i]
    return a`,`void sort(vector<int>& a){
    for(int i=0;i<int(a.size())-1;i++){
        int m=i;
        for(int j=i+1;j<int(a.size());j++)
            if(a[j]<a[m]) m=j;
        swap(a[i],a[m]);
    }
}`),
'insertion-sort':pair(`def sort(a):
    for i in range(1,len(a)):
        j=i
        while j>0 and a[j-1]>a[j]:
            a[j-1],a[j]=a[j],a[j-1]
            j-=1
    return a`,`void sort(vector<int>& a){
    for(int i=1;i<int(a.size());i++)
        for(int j=i;j>0 && a[j-1]>a[j];j--)
            swap(a[j-1],a[j]);
}`),
'merge-sort':pair(`def sort(a):
    if len(a)<2: return a
    m=len(a)//2
    l,r=sort(a[:m]),sort(a[m:])
    out=[]
    i=j=0
    while i<len(l) and j<len(r):
        if l[i]<=r[j]: out.append(l[i]); i+=1
        else: out.append(r[j]); j+=1
    return out+l[i:]+r[j:]`,`void sort(vector<int>& a){
    if(a.size()<2) return;
    int m=a.size()/2;
    vector<int> l(a.begin(),a.begin()+m),r(a.begin()+m,a.end());
    sort(l); sort(r);
    merge(l.begin(),l.end(),r.begin(),r.end(),a.begin());
}`),
'quicksort':pair(`def sort(a):
    if len(a)<2: return a
    p=a[-1]
    return sort([x for x in a[:-1] if x<=p])+[p]+sort([x for x in a[:-1] if x>p])`,`void quick(vector<int>& a,int l,int r){
    if(l>=r) return;
    int p=a[r],i=l;
    for(int j=l;j<r;j++)
        if(a[j]<=p) swap(a[i++],a[j]);
    swap(a[i],a[r]);
    quick(a,l,i-1); quick(a,i+1,r);
}`),
'stack':pair(`stack=[]
stack.append(1)
stack.append(2)
assert stack.pop()==2`,`void example(){
    stack<int> s;
    s.push(1); s.push(2);
    assert(s.top()==2);
    s.pop();
}`),
'queue':pair(`from collections import deque
q=deque([1,2])
assert q.popleft()==1`,`void example(){
    queue<int> q;
    q.push(1); q.push(2);
    assert(q.front()==1);
    q.pop();
}`),
'linked-list':pair(`class Node:
    def __init__(self,value,next=None):
        self.value=value
        self.next=next
def insert_after(node,value):
    node.next=Node(value,node.next)`,`struct Node {int value; Node* next;};
void insert_after(Node& node,int v){
    node.next=new Node{v,node.next};
} // Caller owns allocated nodes.`),
'bfs':pair(`from collections import deque
def traverse(graph,start):
    q=deque([start]); seen={start}; out=[]
    while q:
        u=q.popleft(); out.append(u)
        for v in graph[u]:
            if v not in seen:
                seen.add(v); q.append(v)
    return out`,`vector<int> traverse(const vector<vector<int>>& g,int s){
    queue<int> q; vector<bool> seen(g.size());
    vector<int> out; q.push(s); seen[s]=true;
    while(!q.empty()){
        int u=q.front(); q.pop(); out.push_back(u);
        for(int v:g[u]) if(!seen[v]){seen[v]=true;q.push(v);}
    }
    return out;
}`),
'dfs':pair(`def traverse(graph,start):
    stack=[start]; seen=set(); out=[]
    while stack:
        u=stack.pop()
        if u in seen: continue
        seen.add(u); out.append(u)
        stack.extend(reversed(graph[u]))
    return out`,`vector<int> traverse(const vector<vector<int>>& g,int s){
    stack<int> q; vector<bool> seen(g.size());
    vector<int> out; q.push(s);
    while(!q.empty()){
        int u=q.top();q.pop();
        if(seen[u])continue;seen[u]=true;out.push_back(u);
        for(auto it=g[u].rbegin();it!=g[u].rend();++it)q.push(*it);
    }
    return out;
}`),
'two-pointers':pair(`def pair_sum(a,t):
    l,r=0,len(a)-1
    while l<r:
        s=a[l]+a[r]
        if s==t:return (l,r)
        if s<t:l+=1
        else:r-=1
    return None`,`pair<int,int> pair_sum(const vector<int>& a,int t){
    int l=0,r=int(a.size())-1;
    while(l<r){
        int s=a[l]+a[r];
        if(s==t)return {l,r};
        if(s<t)l++;else r--;
    }
    return {-1,-1};
}`),
'sliding-window':pair(`def sums(a,k):
    if not 1<=k<=len(a):return []
    total=sum(a[:k]);out=[total]
    for i in range(k,len(a)):
        total+=a[i]-a[i-k];out.append(total)
    return out`,`vector<int> sums(const vector<int>& a,int k){
    if(k<1||k>int(a.size()))return {};
    int s=accumulate(a.begin(),a.begin()+k,0);
    vector<int> out{s};
    for(int i=k;i<int(a.size());i++){s+=a[i]-a[i-k];out.push_back(s);}
    return out;
}`),
'dynamic-programming':pair(`def fib(n):
    if n<2:return n
    a=[0,1]
    for i in range(2,n+1):
        a.append(a[i-1]+a[i-2])
    return a[n]`,`long long fib(int n){
    if(n<2)return n;
    vector<long long> a{0,1};
    for(int i=2;i<=n;i++)a.push_back(a[i-1]+a[i-2]);
    return a[n]; // Use n <= 92 to avoid overflow.
}`)
};
