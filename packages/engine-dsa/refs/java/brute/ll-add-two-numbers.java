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
    private LNode build(int[] a) {
        LNode head = null;
        for (int i = a.length - 1; i >= 0; i--) head = new LNode(a[i], head);
        return head;
    }

    private long toNumber(LNode head) {
        long x = 0, place = 1;
        for (LNode cur = head; cur != null; cur = cur.next) {
            x += cur.val * place;
            place *= 10;
        }
        return x;
    }

    public int[] solve(int[] a, int[] b) {
        long total = toNumber(build(a)) + toNumber(build(b));
        LNode dummy = new LNode(0, null), tail = dummy;
        do {
            tail.next = new LNode((int) (total % 10), null);
            tail = tail.next;
            total /= 10;
        } while (total > 0);
        List<Integer> out = new ArrayList<>();
        for (LNode cur = dummy.next; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
