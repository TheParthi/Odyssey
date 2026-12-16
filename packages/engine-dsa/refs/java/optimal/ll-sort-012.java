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
        SNode zero = new SNode(-1, null), one = new SNode(-1, null), two = new SNode(-1, null);
        SNode[] tails = {zero, one, two};
        for (SNode cur = head; cur != null; cur = cur.next) {
            tails[cur.val].next = cur;
            tails[cur.val] = cur;
        }
        tails[2].next = null;
        tails[1].next = two.next;
        tails[0].next = one.next;
        return toArray(zero.next);
    }
}
