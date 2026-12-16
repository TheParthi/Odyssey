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
    public int[] solve(int[] values) {
        LNode head = null;
        for (int i = values.length - 1; i >= 0; i--) head = new LNode(values[i], head);
        int n = 0;
        for (LNode cur = head; cur != null; cur = cur.next) n++;
        LNode mid = head;
        for (int s = 0; s < n / 2; s++) mid = mid.next;
        List<Integer> out = new ArrayList<>();
        for (LNode cur = mid; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
