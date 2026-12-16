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
        SNode head = build(values);
        if (head != null && k > 0) {
            int n = 1;
            SNode tail = head;
            while (tail.next != null) { tail = tail.next; n++; }
            int steps = k % n;
            if (steps > 0) {
                SNode newTail = head;
                for (int i = 1; i < n - steps; i++) newTail = newTail.next;
                tail.next = head;
                head = newTail.next;
                newTail.next = null;
            }
        }
        return toArray(head);
    }
}
