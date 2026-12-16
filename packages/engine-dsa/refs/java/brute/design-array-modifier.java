import java.util.*;

class ArrayModifierBrute {
    private List<Integer> arr;

    ArrayModifierBrute(int[] nums) {
        arr = new ArrayList<>();
        for (int x : nums) arr.add(x);
    }

    void insertAtBeginning(int val) {
        insertAtPosition(val, 1);
    }

    void insertAtEnd(int val) {
        insertAtPosition(val, arr.size() + 1);
    }

    void insertAtPosition(int val, int pos) {
        List<Integer> next = new ArrayList<>();
        for (int k = 0; k < arr.size(); k++) {
            if (k == pos - 1) next.add(val);
            next.add(arr.get(k));
        }
        if (pos == arr.size() + 1) next.add(val);
        arr = next;
    }

    int[] getArray() {
        int[] out = new int[arr.size()];
        for (int i = 0; i < out.length; i++) out[i] = arr.get(i);
        return out;
    }
}

class Solution {
    public int[][] solve(int[] nums, Op[] ops) {
        ArrayModifierBrute box = new ArrayModifierBrute(nums);
        int[][] out = new int[ops.length][];
        for (int i = 0; i < ops.length; i++) {
            Op o = ops[i];
            if (o.op.equals("begin")) box.insertAtBeginning(o.a1);
            else if (o.op.equals("end")) box.insertAtEnd(o.a1);
            else box.insertAtPosition(o.a1, o.a2);
            out[i] = box.getArray();
        }
        return out;
    }
}
