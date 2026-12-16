import java.util.*;

class SNode {
    int val;
    SNode next;
    SNode(int val, SNode next) { this.val = val; this.next = next; }
}

class Solution {
    static SNode build(int[] v) {
        SNode head = null;
        for (int i = v.length - 1; i >= 0; i--) head = new SNode(v[i], head);
        return head;
    }

    static int[] toArray(SNode head) {
        List<Integer> out = new ArrayList<>();
        for (SNode p = head; p != null; p = p.next) out.add(p.val);
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }

    public int[] solve(int[] values, int k) {
        SNode dummy = new SNode(0, build(values));
        SNode groupPrev = dummy;
        while (true) {
            SNode kth = groupPrev;
            for (int i = 0; i < k && kth != null; i++) kth = kth.next;
            if (kth == null) break;
            SNode groupNext = kth.next;
            SNode prev = groupNext, cur = groupPrev.next;
            while (cur != groupNext) {
                SNode next = cur.next;
                cur.next = prev;
                prev = cur;
                cur = next;
            }
            SNode first = groupPrev.next;
            groupPrev.next = kth;
            groupPrev = first;
        }
        return toArray(dummy.next);
    }
}
