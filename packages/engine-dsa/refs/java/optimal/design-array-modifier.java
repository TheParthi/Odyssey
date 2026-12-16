import java.util.*;

class ArrayModifier {
    private final List<Integer> arr = new ArrayList<>();

    ArrayModifier(int[] nums) {
        for (int x : nums) arr.add(x);
    }

    void insertAtBeginning(int val) {
        insertAtPosition(val, 1);
    }

    void insertAtEnd(int val) {
        arr.add(val);
    }

    void insertAtPosition(int val, int pos) {
        arr.add(pos - 1, val);
    }

    int[] getArray() {
        int[] out = new int[arr.size()];
        for (int i = 0; i < out.length; i++) out[i] = arr.get(i);
        return out;
    }
}

class Solution {
    public int[][] solve(int[] nums, Op[] ops) {
        ArrayModifier box = new ArrayModifier(nums);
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
