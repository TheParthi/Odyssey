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
        List<Integer> odd = new ArrayList<>(), even = new ArrayList<>();
        for (int i = 0; i < arr.size(); i++) (i % 2 == 0 ? odd : even).add(arr.get(i));
        arr.clear();
        arr.addAll(odd);
        arr.addAll(even);
        head = null;
        for (int i = arr.size() - 1; i >= 0; i--) head = new LNode(arr.get(i), head);
        List<Integer> out = new ArrayList<>();
        for (LNode cur = head; cur != null; cur = cur.next) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
