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
        int[] count = new int[3];
        for (LNode cur = head; cur != null; cur = cur.next) count[cur.val]++;
        int v = 0;
        for (LNode cur = head; cur != null; cur = cur.next) {
            while (count[v] == 0) v++;
            cur.val = v;
            count[v]--;
        }
        List<Integer> out = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
