import java.util.*;

class FNode {
    int val;
    FNode next, child;

    FNode(int val, FNode child) {
        this.val = val;
        this.child = child;
    }
}

class Solution {
    public int[] solve(int[][] lists) {
        FNode head = null;
        for (int r = lists.length - 1; r >= 0; r--) {
            FNode top = null;
            for (int i = lists[r].length - 1; i >= 0; i--) top = new FNode(lists[r][i], top);
            top.next = head;
            head = top;
        }
        List<Integer> arr = new ArrayList<>();
        for (FNode col = head; col != null; col = col.next)
            for (FNode cur = col; cur != null; cur = cur.child) arr.add(cur.val);
        Collections.sort(arr);
        FNode result = null;
        for (int i = arr.size() - 1; i >= 0; i--) result = new FNode(arr.get(i), result);
        List<Integer> out = new ArrayList<>();
        for (FNode cur = result; cur != null; cur = cur.child) out.add(cur.val);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
