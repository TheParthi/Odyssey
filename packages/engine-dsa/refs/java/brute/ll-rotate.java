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
    public int[] solve(int[] values, int k) {
        LNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new LNode(values[i], head);
        if (head != null && head.next != null) {
            int n = 0;
            for (LNode cur = head; cur != null; cur = cur.next) n++;
            for (int r = 0; r < k % n; r++) {
                LNode before = head;
                while (before.next.next != null) before = before.next;
                LNode last = before.next;
                before.next = null;
                last.next = head;
                head = last;
            }
        }
        List<Integer> out = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
