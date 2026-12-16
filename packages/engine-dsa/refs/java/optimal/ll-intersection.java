import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int val, SNode next) { this.val = val; this.next = next; }
}

class Solution {
    public int solve(int[] a, int[] b, int[] shared) {
        SNode common = null;
        for (int i = shared.length - 1; i >= 0; i--) common = new SNode(shared[i], common);
        SNode headA = common, headB = common;
        for (int i = a.length - 1; i >= 0; i--) headA = new SNode(a[i], headA);
        for (int i = b.length - 1; i >= 0; i--) headB = new SNode(b[i], headB);
        int lenA = 0, lenB = 0;
        for (SNode p = headA; p != null; p = p.next) lenA++;
        for (SNode p = headB; p != null; p = p.next) lenB++;
        SNode pa = headA, pb = headB;
        while (lenA > lenB) { pa = pa.next; lenA--; }
        while (lenB > lenA) { pb = pb.next; lenB--; }
        while (pa != pb) { pa = pa.next; pb = pb.next; }
        return pa == null ? -1 : pa.val;
    }
}
