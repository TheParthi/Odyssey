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
        List<Integer> arr = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) arr.add(cur.val);
        int carry = 1;
        for (int i = arr.size() - 1; i >= 0; i--) {
            int sum = arr.get(i) + carry;
            arr.set(i, sum % 10);
            carry = sum / 10;
        }
        if (carry == 1) arr.add(0, 1);
        head = null;
        for (int i = arr.size() - 1; i >= 0; i--) head = new LNode(arr.get(i), head);
        List<Integer> out = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
