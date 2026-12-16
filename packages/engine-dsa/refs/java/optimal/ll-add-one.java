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

    public int[] solve(int[] values) {
        SNode head = build(values);
        SNode lastNotNine = null;
        for (SNode cur = head; cur != null; cur = cur.next) if (cur.val != 9) lastNotNine = cur;
        if (lastNotNine == null) {
            head = new SNode(1, head);
            lastNotNine = head;
        } else {
            lastNotNine.val++;
        }
        for (SNode cur = lastNotNine.next; cur != null; cur = cur.next) cur.val = 0;
        return toArray(head);
    }
}
