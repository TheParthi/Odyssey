class Solution {
    private int[] dynamicArray(int[] input, int size) {
        int[] arr = new int[size];
        for (int k = 0; k < size; k++) arr[k] = input[k];
        return arr;
    }

    public String solve(int[] nums) {
        int[] ptr = dynamicArray(nums, nums.length);
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < ptr.length; k++) {
            if (k > 0) sb.append(' ');
            sb.append(ptr[k]);
        }
        return sb.toString();
    }
}
