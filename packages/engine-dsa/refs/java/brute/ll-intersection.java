import java.util.*;

class LNode {
    int val;
    LNode next;

    LNode(int val, LNode next) {
        this.val = val;
        this.next = next;
    }
}

class Solution {
    private LNode prepend(int[] a, LNode tail) {
        LNode head = tail;
        for (int i = a.length - 1; i >= 0; i--) head = new LNode(a[i], head);
        return head;
    }

    public int solve(int[] a, int[] b, int[] shared) {
        LNode common = prepend(shared, null);
        LNode headA = prepend(a, common), headB = prepend(b, common);
        Set<LNode> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        for (LNode p = headA; p != null; p = p.next) seen.add(p);
        for (LNode p = headB; p != null; p = p.next) if (seen.contains(p)) return p.val;
        return -1;
    }
}
