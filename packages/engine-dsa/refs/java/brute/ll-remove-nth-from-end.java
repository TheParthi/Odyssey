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
    public int[] solve(int[] values, int n) {
        LNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new LNode(values[i], head);
        int len = 0;
        for (LNode cur = head; cur != null; cur = cur.next) len++;
        if (n == len) {
            head = head.next;
        } else {
            LNode cur = head;
            for (int s = 1; s < len - n; s++) cur = cur.next;
            cur.next = cur.next.next;
        }
        List<Integer> out = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
